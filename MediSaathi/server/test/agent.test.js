import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
const { loadDrugIndex } = await import('../src/services/drugIndex.js');
const { applyGuards, filterForbidden, resolveMed, withSuffix } = await import('../src/agent/guards.js');
const { isEmergency, emergencyResponse } = await import('../src/agent/emergency.js');
const { runAgent } = await import('../src/agent/runAgent.js');
const { DOCTOR_SUFFIX, DOCTOR_SUFFIX_HI, DDINTER_SOURCE } = await import('@ms/shared');

const drugIndex = await loadDrugIndex();
const meals = { wake: '07:00', breakfast: '08:00', lunch: '13:00', dinner: '20:00', bed: '22:00' };
const med = (brand, generics, frequency = 'once', extra = {}) => ({
  brand, generics, strength: '', form: 'tablet', dosePerIntake: 1, frequency, mealRelation: 'after', times: [], ...extra,
});
const base = (over = {}) => ({
  kind: 'schedule', summary: 'Plan', medications: [], reminders: { count: 99, description: 'x' },
  warnings: [], precautions: [], reasons: [], ...over,
});

test('emergency: EN + HI patterns, safe goals pass', () => {
  for (const g of ['I took double my tablets', 'chest pain since morning', "I can't breathe", 'my father fainted', 'overdose', 'मुझे सीने में दर्द है', 'वो बेहोश हो गए']) {
    assert.equal(isEmergency(g), true, g);
  }
  for (const g of ['Make a schedule for Telma 40', 'What do I take tonight?', 'दवाइयों का समय बताओ']) assert.equal(isEmergency(g), false, g);
  assert.equal(emergencyResponse('hi').call, '108');
  assert.match(emergencyResponse('en').message, /108/);
});

test('guard #2: unknown medicines are removed with a warning; wrong strength is not fuzzed', () => {
  const p = applyGuards(base({ medications: [med('Telma 40', ['telmisartan']), med('Zzyxol 10', ['zzz'])] }), { drugIndex, mealTimes: meals });
  assert.deepEqual(p.medications.map((m) => m.brand), ['Telma 40']);
  assert.ok(p.warnings.some((w) => w.text.includes('Zzyxol 10') && w.text.endsWith(DOCTOR_SUFFIX)));
  assert.equal(resolveMed(drugIndex, med('Telma 20', ['telmisartan'])), null, 'Telma 20 must not become Telma 40');
  assert.equal(resolveMed(drugIndex, med('telma 40', ['x'])).brand, 'Telma 40');
});

test('guard #2: generics/strength come from the index, not the model', () => {
  const p = applyGuards(base({ medications: [med('Glycomet 500', ['sugar pill'], 'twice', { strength: '5000 mg' })] }), { drugIndex, mealTimes: meals });
  assert.deepEqual(p.medications[0].generics, ['metformin']);
  assert.equal(p.medications[0].strength, '500 mg');
});

test('guard #3: times are recomputed from meal times; reminder count is computed', () => {
  const p = applyGuards(base({ medications: [med('Glycomet 500', ['metformin'], 'twice', { times: ['03:00', '04:00'] })] }), { drugIndex, mealTimes: meals });
  assert.deepEqual(p.medications[0].times, ['08:15', '20:15']);
  assert.equal(p.reminders.count, 2);
  const custom = applyGuards(base({ medications: [med('Thyronorm 50', ['levothyroxine'], 'custom', { times: ['06:30', 'bad'] })] }), { drugIndex, mealTimes: meals });
  assert.deepEqual(custom.medications[0].times, ['06:30']);
});

test('guard #4: omitted DDInter interactions are appended; severity comes from DDInter; invented pairs dropped', () => {
  const p = applyGuards(
    base({
      medications: [med('Telma 40', ['telmisartan']), med('Ecosprin 75', ['aspirin'])],
      warnings: [{ text: 'Telma and Glycomet clash badly', severity: 'major', pair: ['telmisartan', 'metformin'], source: 'LLM' }],
    }),
    { drugIndex, mealTimes: meals }
  );
  const pairs = p.warnings.filter((w) => w.pair);
  assert.equal(pairs.length, 1, JSON.stringify(p.warnings));
  assert.deepEqual(pairs[0].pair, ['aspirin', 'telmisartan']);
  assert.equal(pairs[0].severity, drugIndex.pair('aspirin', 'telmisartan').level);
  assert.equal(pairs[0].source, DDINTER_SOURCE);
  assert.ok(!p.warnings.some((w) => /clash/.test(w.text)), 'unconfirmed pair warning dropped');
});

test('guard #4: current medicines are included in the interaction check', () => {
  const p = applyGuards(base({ medications: [med('Ecosprin 75', ['aspirin'])] }), {
    drugIndex, mealTimes: meals, currentMeds: [{ brand: 'Telma 40', generics: ['telmisartan'] }],
  });
  assert.ok(p.warnings.some((w) => w.pair && w.text.includes('Telma 40') && w.text.includes('Ecosprin 75')));
});

test('guard #5: every warning ends with the localized doctor suffix', () => {
  const p = applyGuards(base({ warnings: [{ text: 'Take care with alcohol.', severity: 'minor', source: 'label' }] }), { drugIndex, locale: 'hi' });
  assert.ok(p.warnings.every((w) => w.text.endsWith(DOCTOR_SUFFIX_HI)));
  assert.equal(p.warnings[0].severity, 'unknown', 'non-DDInter severity is never trusted');
  assert.equal(withSuffix(`Hello. ${DOCTOR_SUFFIX}`, 'en'), `Hello. ${DOCTOR_SUFFIX}`);
});

test('guard #6: dose-change language is replaced (EN + HI)', () => {
  const safe = 'SAFE';
  assert.equal(filterForbidden('Take it after food. You can double the dose if sugar is high.', safe), 'Take it after food. SAFE');
  assert.equal(filterForbidden('Stop taking Ecosprin before surgery.', safe), 'SAFE');
  assert.equal(filterForbidden('Skip your dose if you feel dizzy.', safe), 'SAFE');
  assert.equal(filterForbidden('दवा बंद कर दें।', safe), 'SAFE');
  assert.equal(filterForbidden('Take Telma 40 after breakfast.', safe), 'Take Telma 40 after breakfast.');
  const p = applyGuards(
    base({ kind: 'answer', summary: 'Increase your dose of Glycomet to two tablets.', answer: 'Please reduce your dose. Drink water.', precautions: ['Stop taking it if tired.'] }),
    { drugIndex }
  );
  assert.ok(!/increase|reduce|stop/i.test(p.summary + p.answer + p.precautions.join(' ')));
  assert.equal(p.medications.length, 0, 'answers never carry medications');
});

// ---- runAgent with a scripted fake LLM (no network) ----
const toolCall = (id, name, args) => ({ id, type: 'function', function: { name, arguments: JSON.stringify(args) } });
const fakeChat = (script) => {
  let i = 0;
  const seen = [];
  const chat = async ({ messages, model }) => {
    seen.push({ model, n: messages.length });
    const next = script[i++];
    if (next instanceof Error) throw next;
    return next;
  };
  chat.seen = seen;
  return chat;
};
const ctx = () => ({ uid: 'u1', tz: 'Asia/Kolkata', profile: { mealTimes: meals }, currentMeds: [] });
const tools = { search_drug: ({ name }) => ({ match: drugIndex.resolve(name) }) };
const goodProposal = base({ medications: [med('Telma 40', ['telmisartan'])] });

test('runAgent: tool call → submit → guarded proposal', async () => {
  const chat = fakeChat([
    { role: 'assistant', content: null, tool_calls: [toolCall('a', 'search_drug', { name: 'Telma 40' })] },
    { role: 'assistant', content: null, tool_calls: [toolCall('b', 'submit_proposal', goodProposal)] },
  ]);
  const r = await runAgent({ goal: 'Telma 40', locale: 'en', ctx: ctx(), tools, drugIndex, db: () => null, chat, models: ['m1', 'm2'] });
  assert.equal(r.steps, 2);
  assert.equal(r.proposal.reminders.count, 1);
  assert.deepEqual(r.proposal.medications[0].times, ['08:15']);
});

test('runAgent: one repair round, then 502', async () => {
  const bad = toolCall('x', 'submit_proposal', { kind: 'write' });
  const ok = await runAgent({
    goal: 'g', locale: 'en', ctx: ctx(), tools, drugIndex, db: () => null, models: ['m1', 'm2'],
    chat: fakeChat([{ role: 'assistant', tool_calls: [bad] }, { role: 'assistant', tool_calls: [toolCall('y', 'submit_proposal', goodProposal)] }]),
  });
  assert.equal(ok.proposal.kind, 'schedule');
  await assert.rejects(
    runAgent({ goal: 'g', locale: 'en', ctx: ctx(), tools, drugIndex, db: () => null, models: ['m1', 'm2'], chat: fakeChat([{ role: 'assistant', tool_calls: [bad] }, { role: 'assistant', tool_calls: [bad] }]) }),
    (e) => e.code === 'AGENT_INVALID' && e.status === 502
  );
});

test('runAgent: 429 switches to the fallback model once', async () => {
  const err = Object.assign(new Error('rate'), { status: 429 });
  const chat = fakeChat([err, { role: 'assistant', tool_calls: [toolCall('b', 'submit_proposal', goodProposal)] }]);
  const r = await runAgent({ goal: 'g', locale: 'en', ctx: ctx(), tools, drugIndex, db: () => null, chat, models: ['main', 'fallback'] });
  assert.equal(r.model, 'fallback');
  assert.deepEqual(chat.seen.map((s) => s.model), ['main', 'fallback']);
});

test('runAgent: gives up after 6 steps without a proposal', async () => {
  const chat = fakeChat(Array.from({ length: 6 }, () => ({ role: 'assistant', content: 'thinking' })));
  await assert.rejects(
    runAgent({ goal: 'g', locale: 'en', ctx: ctx(), tools, drugIndex, db: () => null, chat, models: ['m1', 'm2'] }),
    (e) => e.code === 'AGENT_NO_RESULT'
  );
});

test('guard #2: medicines the user already takes are not re-added', () => {
  const p = applyGuards(base({ medications: [med('Telma 40', ['telmisartan']), med('Atorva 10', ['atorvastatin'])] }), {
    drugIndex, mealTimes: meals, currentMeds: [{ brand: 'Telma 40', generics: ['telmisartan'] }],
  });
  assert.deepEqual(p.medications.map((m) => m.brand), ['Atorva 10']);
  assert.equal(p.reminders.count, 1);
});

test('guard #3: a once-daily medicine timed in the evening keeps the night slot', () => {
  const p = applyGuards(base({ medications: [med('Atorva 10', ['atorvastatin'], 'once', { mealRelation: 'any', times: ['20:00'] })] }), { drugIndex, mealTimes: meals });
  assert.deepEqual(p.medications[0].times, ['20:00']);
  const morning = applyGuards(base({ medications: [med('Atorva 10', ['atorvastatin'], 'once', { mealRelation: 'any', times: ['09:00'] })] }), { drugIndex, mealTimes: meals });
  assert.deepEqual(morning.medications[0].times, ['08:00']);
});
