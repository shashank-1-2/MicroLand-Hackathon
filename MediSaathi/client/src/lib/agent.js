import { api } from './api.js';

// The agent may run up to 25 s on the server (PLAN §10.2), so the client waits longer than the 20 s default.
const AGENT_TIMEOUT_MS = 35_000;

/** @param {string} goal @param {'en'|'hi'} locale */
export const propose = (goal, locale) =>
  api('/api/agent/propose', {
    method: 'POST',
    body: { goal, locale },
    timeoutMs: AGENT_TIMEOUT_MS,
  });

/** @param {string} id → { medicationIds, doseEventsCreated } */
export const approveProposal = (id) =>
  api(`/api/agent/proposals/${id}/approve`, { method: 'POST', body: {} });

/** @param {string} id */
export const rejectProposal = (id) =>
  api(`/api/agent/proposals/${id}/reject`, { method: 'POST', body: {} });
