import { proposalSchema } from '@ms/shared';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { AppError } from '../lib/errors.js';
import { chat as defaultChat } from '../lib/llm.js';
import { TOOL_DEFS } from './toolDefs.js';
import { systemPrompt } from './prompt.js';
import { applyGuards } from './guards.js';
import { loadCurrentMeds } from './tools.js';

const MAX_STEPS = 6;
const TIMEOUT_MS = 25_000;

const parseArgs = (s) => {
  try {
    return { ok: true, value: JSON.parse(s || '{}') };
  } catch {
    return { ok: false };
  }
};
const retryable = (e) => e?.status === 429 || (e?.status >= 500 && e?.status < 600) || e?.code === 'ECONNRESET';

/**
 * Bounded tool-calling loop (PLAN §10.2). Returns a guarded, schema-valid proposal.
 * @param {{ goal: string, locale: 'en'|'hi', ctx: { uid: string, tz: string, profile: object }, tools: Record<string, Function>,
 *   drugIndex: object, db: () => FirebaseFirestore.Firestore, chat?: typeof defaultChat, models?: [string, string], timeoutMs?: number }} opts
 * @returns {Promise<{ proposal: object, model: string, steps: number }>}
 */
export async function runAgent({ goal, locale, ctx, tools, drugIndex, db, chat = defaultChat, models, timeoutMs = TIMEOUT_MS }) {
  let [model, fallback] = models ?? [env.GEMINI_MODEL, env.GEMINI_FALLBACK_MODEL];
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const messages = [
    { role: 'system', content: systemPrompt(locale, ctx.profile?.mealTimes) },
    { role: 'user', content: goal },
  ];
  let repaired = false;
  let force; // tool name to force on the next call
  try {
    for (let step = 1; step <= MAX_STEPS; step++) {
      let msg;
      try {
        msg = await chat({ model, messages, tools: TOOL_DEFS, toolChoice: force, signal: ac.signal });
      } catch (e) {
        if (ac.signal.aborted) throw new AppError('AGENT_TIMEOUT', 504, 'The assistant took too long. Please try again.');
        if (!fallback || !retryable(e)) throw e;
        logger.warn({ status: e.status, model }, 'agent: switching to fallback model');
        model = fallback;
        fallback = null;
        msg = await chat({ model, messages, tools: TOOL_DEFS, toolChoice: force, signal: ac.signal });
      }
      messages.push(msg);
      const calls = msg.tool_calls ?? [];
      force = undefined;
      if (!calls.length) {
        messages.push({ role: 'user', content: 'Call submit_proposal with your final answer.' });
        force = 'submit_proposal';
        continue;
      }
      for (const call of calls) {
        const name = call.function?.name;
        const args = parseArgs(call.function?.arguments);
        const reply = (content) => messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(content) });
        if (!args.ok) {
          reply({ error: 'Arguments were not valid JSON. Try again.' });
          continue;
        }
        if (name === 'submit_proposal') {
          const parsed = proposalSchema.safeParse(args.value);
          if (!parsed.success) {
            if (repaired) throw new AppError('AGENT_INVALID', 502, 'The assistant could not make a plan. Please add the medicine manually.');
            repaired = true;
            reply({ error: 'Invalid proposal. Fix these fields and call submit_proposal again.', issues: parsed.error.issues.slice(0, 8) });
            continue;
          }
          if (!ctx.currentMeds) ctx.currentMeds = await loadCurrentMeds(db(), ctx.uid);
          const proposal = applyGuards(parsed.data, { drugIndex, mealTimes: ctx.profile?.mealTimes, currentMeds: ctx.currentMeds, locale });
          return { proposal, model, steps: step };
        }
        const fn = tools[name];
        if (!fn) {
          reply({ error: `Unknown tool ${name}` });
          continue;
        }
        try {
          const result = await fn(args.value, ctx);
          if (env.LOG_AGENT_DEBUG) logger.debug({ tool: name, args: args.value, result }, 'agent tool');
          reply(result);
        } catch (e) {
          logger.warn({ tool: name, err: e.message }, 'agent tool failed');
          reply({ error: 'Tool failed' });
        }
      }
    }
    throw new AppError('AGENT_NO_RESULT', 502, 'The assistant could not finish. Please try again.');
  } catch (e) {
    if (ac.signal.aborted && !(e instanceof AppError)) throw new AppError('AGENT_TIMEOUT', 504, 'The assistant took too long. Please try again.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
