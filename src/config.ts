/**
 * Central configuration. All integration settings come from Vite env vars
 * (see .env.example). No secrets belong here: VITE_* values are public in the
 * browser bundle. API keys and SMTP credentials live in n8n only.
 */
const clean = (value: string | undefined): string => (value ?? '').trim();

export const config = {
  chatWebhookUrl: clean(import.meta.env.VITE_N8N_CHAT_WEBHOOK_URL),
  ticketWebhookUrl: clean(import.meta.env.VITE_N8N_TICKET_WEBHOOK_URL),
  notifyWebhookUrl: clean(import.meta.env.VITE_N8N_NOTIFY_WEBHOOK_URL),
  alertWebhookUrl: clean(import.meta.env.VITE_N8N_ALERT_WEBHOOK_URL),
  /** LLM calls can be slow; give n8n time before showing an error. */
  requestTimeoutMs: 45_000,
} as const;

export function isConfigured(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export interface IntegrationInfo {
  key: 'chat' | 'ticket' | 'notify' | 'alert';
  label: string;
  envVar: string;
  url: string;
  configured: boolean;
  required: boolean;
  workflow: string;
}

export function getIntegrations(): IntegrationInfo[] {
  const defs = [
    {
      key: 'chat',
      label: 'AI Chat webhook',
      envVar: 'VITE_N8N_CHAT_WEBHOOK_URL',
      url: config.chatWebhookUrl,
      required: true,
      workflow: 'Workflow D: AI Chat Responder',
    },
    {
      key: 'ticket',
      label: 'Ticket AI processing webhook',
      envVar: 'VITE_N8N_TICKET_WEBHOOK_URL',
      url: config.ticketWebhookUrl,
      required: true,
      workflow: 'Workflow A: AI Ticket Processing',
    },
    {
      key: 'notify',
      label: 'Customer notification webhook',
      envVar: 'VITE_N8N_NOTIFY_WEBHOOK_URL',
      url: config.notifyWebhookUrl,
      required: false,
      workflow: 'Workflow B: Customer Notification',
    },
    {
      key: 'alert',
      label: 'High-priority alert webhook',
      envVar: 'VITE_N8N_ALERT_WEBHOOK_URL',
      url: config.alertWebhookUrl,
      required: false,
      workflow: 'Workflow C: High Priority Alert',
    },
  ] as const;
  return defs.map((d) => ({ ...d, configured: isConfigured(d.url) }));
}

/** Shows only host + last path segment so the URL is recognisable but not fully echoed. */
export function describeUrl(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split('/').filter(Boolean).pop() ?? '';
    return `${u.host}/…/${last}`;
  } catch {
    return 'invalid URL';
  }
}
