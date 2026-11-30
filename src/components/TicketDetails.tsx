import { useState } from 'react';
import { Check, Copy, Mail, RefreshCw, Siren, Sparkles, Trash2 } from 'lucide-react';
import { useTickets } from '../context/TicketContext';
import { formatDate } from '../lib/format';
import { STATUSES, type AutomationResult, type Status, type Ticket } from '../types';
import { CategoryBadge, Pill, PriorityBadge, SentimentBadge, Spinner, StatusBadge, type Tone } from './ui';

const AUTOMATION_TONE: Record<AutomationResult['state'], Tone> = {
  pending: 'blue',
  sent: 'green',
  failed: 'red',
  skipped: 'slate',
};

function AutomationRow({ icon: Icon, label, result }: { icon: typeof Mail; label: string; result?: AutomationResult }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <div className="flex items-start gap-2">
        <Icon className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden />
        <div>
          <p className="text-sm font-medium text-slate-800">{label}</p>
          <p className="text-xs text-slate-500">{result?.detail ?? 'No automation recorded.'}</p>
        </div>
      </div>
      {result && (
        <Pill tone={AUTOMATION_TONE[result.state]}>
          {result.state === 'pending' && <Spinner className="h-3 w-3" />}
          {result.state}
        </Pill>
      )}
    </div>
  );
}

export default function TicketDetails({ ticket, onDeleted }: { ticket: Ticket; onDeleted: () => void }) {
  const { setStatus, deleteTicket, reanalyze, applyAiSuggestion } = useTickets();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [copied, setCopied] = useState(false);
  const ai = ticket.ai;

  async function copyReply() {
    if (!ai) return;
    try {
      await navigator.clipboard.writeText(ai.suggestedResponse);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy the suggested response:', ai.suggestedResponse);
    }
  }

  async function rerun() {
    setAnalysing(true);
    try {
      await reanalyze(ticket.id);
    } finally {
      setAnalysing(false);
    }
  }

  const sourceBanner = ai && {
    'n8n-ai': { tone: 'green' as Tone, text: 'AI classification returned by your n8n workflow' },
    'demo-rules': { tone: 'amber' as Tone, text: 'DEMO FALLBACK: rule-based keyword matching, not an AI result' },
    sample: { tone: 'slate' as Tone, text: 'Sample data: pre-generated, not produced by an AI model' },
  }[ai.source];

  const differs = ai && (ai.category !== ticket.category || ai.priority !== ticket.priority);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-mono text-slate-500">{ticket.id}</span>
          <StatusBadge value={ticket.status} />
          <CategoryBadge value={ticket.category} />
          <PriorityBadge value={ticket.priority} />
          {ticket.isSample && <Pill tone="amber">Sample</Pill>}
        </div>
        <h3 className="mt-2 text-lg font-semibold text-slate-900">{ticket.subject}</h3>
      </div>

      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-slate-500">Customer</dt>
          <dd className="font-medium text-slate-800">{ticket.customerName}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-slate-500">Email</dt>
          <dd className="truncate">
            <a className="font-medium text-violet-600 hover:underline" href={`mailto:${ticket.customerEmail}`}>
              {ticket.customerEmail}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Created</dt>
          <dd className="font-medium text-slate-800">{formatDate(ticket.createdAt)}</dd>
        </div>
      </dl>

      <div>
        <p className="text-xs text-slate-500">Description</p>
        <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{ticket.description}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[180px] flex-1 sm:flex-none">
          <label htmlFor="td-status" className="label">
            Status
          </label>
          <select id="td-status" className="input" value={ticket.status} onChange={(e) => void setStatus(ticket.id, e.target.value as Status)}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">Delete this ticket?</span>
            <button
              type="button"
              className="btn-danger-solid"
              onClick={async () => {
                await deleteTicket(ticket.id);
                onDeleted();
              }}
            >
              Yes, delete
            </button>
            <button type="button" className="btn-secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn-danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        )}
      </div>

      <section className="rounded-xl border border-slate-200">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Sparkles className="h-4 w-4 text-violet-500" aria-hidden /> AI analysis
          </h4>
          <button type="button" className="btn-secondary !px-2.5 !py-1.5 text-xs" onClick={() => void rerun()} disabled={analysing}>
            {analysing ? <Spinner className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />} Re-run analysis
          </button>
        </header>
        {ai && sourceBanner ? (
          <div className="space-y-3 p-4">
            <Pill tone={sourceBanner.tone}>{sourceBanner.text}</Pill>
            {ai.note && <p className="text-xs text-slate-500">{ai.note}</p>}
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-slate-500">Classified as</span>
              <CategoryBadge value={ai.category} />
              <PriorityBadge value={ai.priority} />
              <span className="text-slate-500">Sentiment</span>
              <SentimentBadge value={ai.sentiment} />
            </div>
            {differs && (
              <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => void applyAiSuggestion(ticket.id)}>
                Apply AI category and priority to ticket
              </button>
            )}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-xs text-slate-500">Suggested response</p>
                <button type="button" className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700" onClick={() => void copyReply()}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="whitespace-pre-wrap rounded-lg bg-violet-50/60 p-3 text-sm text-slate-700">{ai.suggestedResponse}</p>
            </div>
            <p className="text-xs text-slate-400">Analysed {formatDate(ai.analyzedAt)}</p>
          </div>
        ) : (
          <p className="p-4 text-sm text-slate-500">No AI analysis stored for this ticket.</p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 px-4 py-2">
        <h4 className="pt-2 text-sm font-semibold text-slate-900">Automations</h4>
        <div className="divide-y divide-slate-100">
          <AutomationRow icon={Mail} label="Customer acknowledgement email (Workflow B)" result={ticket.automation?.acknowledgement} />
          <AutomationRow icon={Siren} label="High priority admin alert (Workflow C)" result={ticket.automation?.adminAlert} />
        </div>
      </section>
    </div>
  );
}
