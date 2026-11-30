/**
 * Small local log of every n8n webhook call made from this browser.
 * It exists so the UI can show real success/failure instead of assuming.
 */
export type WorkflowKey = 'chat' | 'ticket' | 'notify' | 'alert';

export interface ActivityEntry {
  id: string;
  time: string;
  workflow: WorkflowKey;
  ok: boolean;
  detail: string;
  ms?: number;
}

const KEY = 'supportflow.activity.v1';
const MAX = 30;
export const ACTIVITY_EVENT = 'supportflow:activity';

export function getActivity(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function logActivity(entry: Omit<ActivityEntry, 'id' | 'time'>): void {
  const full: ActivityEntry = {
    ...entry,
    id: Math.random().toString(36).slice(2),
    time: new Date().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify([full, ...getActivity()].slice(0, MAX)));
  } catch {
    /* storage full or unavailable: logging is best effort */
  }
  window.dispatchEvent(new Event(ACTIVITY_EVENT));
}

export function clearActivity(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(ACTIVITY_EVENT));
}
