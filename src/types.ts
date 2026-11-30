export const CATEGORIES = ['Billing', 'Technical', 'Account', 'General'] as const;
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'] as const;
export const SENTIMENTS = ['Positive', 'Neutral', 'Negative'] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];
export type Sentiment = (typeof SENTIMENTS)[number];

/**
 * Where an AI analysis came from. The UI always shows this so a rule-based
 * fallback is never mistaken for a real AI result.
 *  - n8n-ai:     returned by the n8n workflow (real LLM call)
 *  - demo-rules: local keyword rules used because n8n/LLM was unavailable
 *  - sample:     pre-generated data shipped with the demo
 */
export type AnalysisSource = 'n8n-ai' | 'demo-rules' | 'sample';

export interface AiAnalysis {
  category: Category;
  priority: Priority;
  sentiment: Sentiment;
  suggestedResponse: string;
  source: AnalysisSource;
  analyzedAt: string;
  note?: string;
}

export type AutomationState = 'pending' | 'sent' | 'failed' | 'skipped';

export interface AutomationResult {
  state: AutomationState;
  detail: string;
  at?: string;
}

export interface TicketAutomation {
  acknowledgement: AutomationResult;
  adminAlert: AutomationResult;
}

export interface Ticket {
  id: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  createdAt: string;
  firstResponseAt?: string;
  isSample?: boolean;
  ai?: AiAnalysis;
  automation?: TicketAutomation;
}

export interface NewTicketInput {
  customerName: string;
  customerEmail: string;
  subject: string;
  description: string;
  /** undefined means "let AI decide" */
  category?: Category;
  priority?: Priority;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** n8n = real AI reply, demo = rule-based demo reply, error = failed request, system = local welcome text */
  source: 'n8n' | 'demo' | 'error' | 'system';
  time: string;
}
