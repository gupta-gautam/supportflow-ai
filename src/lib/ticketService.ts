/**
 * Orchestrates AI analysis and automations for a ticket. Always reports the
 * true outcome: if n8n fails the result is labelled as a demo fallback or
 * marked "failed", never as success.
 */
import { config, isConfigured } from '../config';
import type { AiAnalysis, NewTicketInput, Ticket, TicketAutomation } from '../types';
import { classifyTicket, sendAcknowledgement, sendAdminAlert } from './api';
import { classifyByRules, suggestedReply } from './fallback';

function fallbackAnalysis(
  input: Pick<NewTicketInput, 'customerName' | 'subject' | 'description'>,
  note: string,
): AiAnalysis {
  const r = classifyByRules(`${input.subject} ${input.description}`);
  return {
    ...r,
    suggestedResponse: suggestedReply(r.category, input.customerName),
    source: 'demo-rules',
    analyzedAt: new Date().toISOString(),
    note,
  };
}

export async function analyzeTicket(
  input: Pick<NewTicketInput, 'customerName' | 'customerEmail' | 'subject' | 'description'>,
): Promise<AiAnalysis> {
  if (!isConfigured(config.ticketWebhookUrl)) {
    return fallbackAnalysis(input, 'The n8n ticket webhook is not configured.');
  }
  try {
    const result = await classifyTicket(input);
    return { ...result, source: 'n8n-ai', analyzedAt: new Date().toISOString() };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown error';
    return fallbackAnalysis(input, `The n8n AI call failed (${msg}).`);
  }
}

const now = () => new Date().toISOString();

export async function runAutomations(ticket: Ticket): Promise<TicketAutomation> {
  const [acknowledgement, adminAlert] = await Promise.all([
    (async () => {
      if (!isConfigured(config.notifyWebhookUrl)) {
        return {
          state: 'skipped' as const,
          detail: 'Notification webhook not configured. No email was sent.',
          at: now(),
        };
      }
      try {
        const r = await sendAcknowledgement(ticket);
        return { state: r.sent ? ('sent' as const) : ('failed' as const), detail: r.detail, at: now() };
      } catch (e) {
        return {
          state: 'failed' as const,
          detail: e instanceof Error ? e.message : 'Request failed',
          at: now(),
        };
      }
    })(),
    (async () => {
      if (ticket.priority !== 'High') {
        return { state: 'skipped' as const, detail: 'Not a High priority ticket.', at: now() };
      }
      if (!isConfigured(config.alertWebhookUrl)) {
        return {
          state: 'skipped' as const,
          detail: 'Alert webhook not configured. No admin notification was sent.',
          at: now(),
        };
      }
      try {
        const r = await sendAdminAlert(ticket);
        return { state: r.sent ? ('sent' as const) : ('failed' as const), detail: r.detail, at: now() };
      } catch (e) {
        return {
          state: 'failed' as const,
          detail: e instanceof Error ? e.message : 'Request failed',
          at: now(),
        };
      }
    })(),
  ]);
  return { acknowledgement, adminAlert };
}
