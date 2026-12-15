import OpenAI from 'openai';
import { env } from '../config/env.js';

export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/';

let client;
/** Lazily-created OpenAI SDK client pointed at Gemini's OpenAI-compatible endpoint. */
export function llm() {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');
  client ??= new OpenAI({ apiKey: env.GEMINI_API_KEY, baseURL: GEMINI_BASE_URL, maxRetries: 0 });
  return client;
}

/**
 * One chat completion with tools. Returns the assistant message.
 * `toolChoice` forces a tool by name (used to make the model submit after it answered in plain text).
 * @param {{ model: string, messages: object[], tools: object[], toolChoice?: string, signal?: AbortSignal }} opts
 */
export async function chat({ model, messages, tools, toolChoice, signal }) {
  const tool_choice = toolChoice ? { type: 'function', function: { name: toolChoice } } : 'auto';
  const res = await llm().chat.completions.create(
    { model, messages, tools, tool_choice, temperature: 0.2, max_completion_tokens: 4000, reasoning_effort: env.GEMINI_REASONING },
    { signal }
  );
  return res.choices[0].message;
}
