/**
 * n8n webhook client. Every function either returns data validated from the
 * n8n response or throws ApiError. Nothing here fabricates a success.
 */
import { config } from '../config';
import {
  CATEGORIES,
  PRIORITIES,
  SENTIMENTS,
  type Category,
  type Priority,
  type Sentiment,
  type Ticket,
} from '../types';
import { logActivity, type WorkflowKey } from './activityLog';

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function postJson(url: string, body: unknown, workflow: WorkflowKey): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.requestTimeoutMs);
  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();

    if (!res.ok) {
      let detail = '';
      try {
        const parsed = JSON.parse(text) as { error?: unknown; message?: unknown; details?: unknown };
        const msg = parsed.message ?? parsed.error;
        if (typeof msg === 'string') detail = `: ${msg}`;
        if (Array.isArray(parsed.details)) detail += ` (${parsed.details.join('; ')})`;
      } catch {
        /* non-JSON error body */
      }
      const hint =
        res.status === 404
          ? ' (is the workflow Active, and are you using the Production URL?)'
          : res.status >= 500
            ? ' (check the n8n execution log for the failing node)'
            : '';
      throw new ApiError(`n8n responded with HTTP ${res.status}${detail}${hint}`);
    }

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError('n8n returned a response that is not valid JSON');
    }
    logActivity({ workflow, ok: true, detail: `HTTP ${res.status}`, ms: elapsed() });
    return data;
  } catch (err) {
    let message: string;
    if (err instanceof ApiError) message = err.message;
    else if (err instanceof DOMException && err.name === 'AbortError')
      message = `Request timed out after ${Math.round(config.requestTimeoutMs / 1000)}s`;
    else
      message =
        'Could not reach n8n. Check that n8n is running, the workflow is Active, and CORS is allowed (the provided workflows allow all origins).';
    logActivity({ workflow, ok: false, detail: message, ms: elapsed() });
    throw new ApiError(message);
  } finally {
    clearTimeout(timer);
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  return allowed.find((a) => a === value) ?? null;
}

/* ---------- Chat (Workflow D) ---------- */

export async function sendChatMessage(
  message: string,
  history: { role: 'user' | 'assistant'; text: string }[],
  sessionId: string,
): Promise<string> {
  const data = await postJson(config.chatWebhookUrl, { message, history, sessionId }, 'chat');
  const reply = isRecord(data) ? data.reply : undefined;
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new ApiError('n8n chat workflow returned no "reply" field');
  }
  return reply.trim();
}

/* ---------- Ticket classification (Workflow A) ---------- */

export interface ClassificationResult {
  category: Category;
  priority: Priority;
  sentiment: Sentiment;
  suggestedResponse: string;
}

export async function classifyTicket(input: {
  customerName: string;
  customerEmail: string;
  subject: string;
  description: string;
  test?: boolean;
}): Promise<ClassificationResult> {
  const data = await postJson(config.ticketWebhookUrl, input, 'ticket');
  if (!isRecord(data)) throw new ApiError('n8n ticket workflow returned an unexpected payload');
  const category = pick<Category>(data.category, CATEGORIES);
  const priority = pick<Priority>(data.priority, PRIORITIES);
  const sentiment = pick<Sentiment>(data.sentiment, SENTIMENTS);
  const suggestedResponse = typeof data.suggestedResponse === 'string' ? data.suggestedResponse : '';
  if (!category || !priority || !sentiment || !suggestedResponse.trim()) {
    throw new ApiError(
      'n8n ticket workflow returned an invalid category, priority, sentiment or suggestedResponse',
    );
  }
  return { category, priority, sentiment, suggestedResponse: suggestedResponse.trim() };
}

/* ---------- Notifications (Workflows B and C) ---------- */

export interface DeliveryResult {
  sent: boolean;
  detail: string;
}

function ticketPayload(ticket: Ticket) {
  return {
    ticketId: ticket.id,
    customerName: ticket.customerName,
    customerEmail: ticket.customerEmail,
    subject: ticket.subject,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    sentiment: ticket.ai?.sentiment ?? null,
    createdAt: ticket.createdAt,
  };
}

/** Workflow B. Returns sent=false (not throws) when n8n answered but the email failed. */
export async function sendAcknowledgement(ticket: Ticket): Promise<DeliveryResult> {
  const data = await postJson(config.notifyWebhookUrl, ticketPayload(ticket), 'notify');
  if (isRecord(data) && data.sent === true) {
    return { sent: true, detail: `Acknowledgement email sent to ${ticket.customerEmail}` };
  }
  const reason = isRecord(data) && typeof data.error === 'string' ? data.error : 'unknown reason';
  return { sent: false, detail: `Email not sent: ${reason}` };
}

/** Workflow C. Only called for High priority tickets. */
export async function sendAdminAlert(ticket: Ticket): Promise<DeliveryResult> {
  const data = await postJson(config.alertWebhookUrl, ticketPayload(ticket), 'alert');
  if (isRecord(data) && data.alerted === true) {
    return { sent: true, detail: 'Admin alert email sent' };
  }
  const reason = isRecord(data) && typeof data.error === 'string' ? data.error : 'unknown reason';
  return { sent: false, detail: `Alert not sent: ${reason}` };
}
