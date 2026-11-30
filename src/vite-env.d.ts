/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_N8N_CHAT_WEBHOOK_URL?: string;
  readonly VITE_N8N_TICKET_WEBHOOK_URL?: string;
  readonly VITE_N8N_NOTIFY_WEBHOOK_URL?: string;
  readonly VITE_N8N_ALERT_WEBHOOK_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
