import { HttpError } from './validate.js';

const SYSTEM = `You organise medicine reminders. Reply with JSON only:
{"medicines":[{"name":"","dosage":"","condition":"","times":["08:00"],"instructions":""}],
 "warnings":[""],"reasoning":""}
Rules: copy each name and dosage exactly as the user wrote it. Never add, remove or change a
medicine or dose. Do not diagnose. Warnings are questions to raise with a doctor or pharmacist.`;

const squash = (s) => String(s).toLowerCase().replace(/\s+/g, '');

// Rejects anything the user did not actually say.
export function guard(plan, prompt) {
  if (!Array.isArray(plan?.medicines) || !plan.medicines.length) {
    throw new HttpError(422, 'No medicines found. Say each name with its dose, e.g. "Metformin 500mg".');
  }
  const said = squash(prompt);
  for (const m of plan.medicines) {
    const dose = squash(m.dosage || '');
    const doseSaid = dose && new RegExp(`(?<![\\d.])${dose.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(said);
    if (!m.name || !said.includes(squash(m.name)) || !doseSaid) {
      throw new HttpError(422, 'The draft did not match your words, so it was discarded. Please try again.');
    }
  }
  const warnings = (Array.isArray(plan.warnings) ? plan.warnings : []).map(String);
  warnings.push('Check these times and any food instructions with your doctor or pharmacist.');
  return { medicines: plan.medicines, warnings, reasoning: String(plan.reasoning || '') };
}

// Used when no AI key is configured: reads "Name 500mg" pairs, suggests one morning slot.
export function simplePlan(prompt) {
  const found = [...prompt.matchAll(/([A-Za-z][A-Za-z-]{2,})\s+(\d+(?:\.\d+)?\s?(?:mg|mcg|ml|g|iu)\b)/gi)];
  return {
    medicines: found.map(([, name, dosage]) => ({
      name, dosage, condition: '', times: ['08:00'], instructions: 'Confirm timing with your doctor',
    })),
    warnings: ['Basic mode: no interaction check was done.'],
    reasoning: 'Placeholder 08:00 times. Edit them to match your prescription.',
  };
}

export async function makePlan(prompt) {
  const { LLM_URL, LLM_KEY, LLM_MODEL } = process.env;
  if (!LLM_URL || !LLM_KEY) return guard(simplePlan(prompt), prompt);
  const res = await fetch(LLM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LLM_KEY}` },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new HttpError(502, 'AI service is unavailable');
  let plan;
  try {
    const content = (await res.json()).choices[0].message.content;
    plan = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1));
  } catch {
    throw new HttpError(502, 'AI reply could not be read. Please try again.');
  }
  return guard(plan, prompt);
}
