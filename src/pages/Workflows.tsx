import { useEffect, useState } from 'react';
import { ArrowRight, Download, FileJson, History, Trash2 } from 'lucide-react';
import { getIntegrations } from '../config';
import {
  ACTIVITY_EVENT,
  clearActivity,
  getActivity,
  type ActivityEntry,
  type WorkflowKey,
} from '../lib/activityLog';
import { downloadFile, formatDate } from '../lib/format';
import { Card, EmptyState, PageHeader, Pill } from '../components/ui';
import wfA from '../../n8n/workflows/workflow-a-ai-ticket-processing.json?raw';
import wfB from '../../n8n/workflows/workflow-b-customer-notification.json?raw';
import wfC from '../../n8n/workflows/workflow-c-high-priority-alert.json?raw';
import wfD from '../../n8n/workflows/workflow-d-ai-chat-responder.json?raw';

interface WorkflowDef {
  key: WorkflowKey;
  title: string;
  purpose: string;
  steps: string[];
  file: string;
  json: string;
  credentials: string;
  edit: string;
}

const WORKFLOWS: WorkflowDef[] = [
  {
    key: 'ticket',
    title: 'A. AI Ticket Processing',
    purpose: 'Classifies a new ticket (category, priority, sentiment) and drafts a reply with an LLM.',
    steps: ['Webhook Trigger', 'Validate Input', 'AI Classification', 'Structure JSON', 'Respond to Webhook'],
    file: 'workflow-a-ai-ticket-processing.json',
    json: wfA,
    credentials: 'HTTP Header Auth (LLM API key)',
    edit: 'Config node: llmApiUrl, llmModel',
  },
  {
    key: 'notify',
    title: 'B. Customer Notification',
    purpose: 'Sends the customer an acknowledgement email after a ticket is created.',
    steps: ['Webhook Trigger', 'Prepare Acknowledgement', 'Email Notification', 'Respond to Webhook'],
    file: 'workflow-b-customer-notification.json',
    json: wfB,
    credentials: 'SMTP account',
    edit: 'Config node: fromEmail, companyName',
  },
  {
    key: 'alert',
    title: 'C. High Priority Alert',
    purpose: 'Emails an administrator when a ticket is classified as High priority.',
    steps: ['Webhook Trigger', 'Check Priority', 'If High: Admin Notification', 'Respond to Webhook'],
    file: 'workflow-c-high-priority-alert.json',
    json: wfC,
    credentials: 'SMTP account',
    edit: 'Config node: adminEmail, fromEmail',
  },
  {
    key: 'chat',
    title: 'D. AI Chat Responder',
    purpose: 'Answers customer chat messages with an LLM. Powers the Support Chat page.',
    steps: ['Webhook Trigger', 'Validate Input', 'AI Reply', 'Structure Reply', 'Respond to Webhook'],
    file: 'workflow-d-ai-chat-responder.json',
    json: wfD,
    credentials: 'HTTP Header Auth (LLM API key)',
    edit: 'Config node: llmApiUrl, llmModel, companyName',
  },
];

export default function Workflows() {
  const [log, setLog] = useState<ActivityEntry[]>(getActivity);
  const integrations = getIntegrations();

  useEffect(() => {
    const refresh = () => setLog(getActivity());
    window.addEventListener(ACTIVITY_EVENT, refresh);
    return () => window.removeEventListener(ACTIVITY_EVENT, refresh);
  }, []);

  return (
    <>
      <PageHeader
        title="Automation Workflows"
        subtitle="n8n workflows that power AI chat, ticket classification and notifications"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {WORKFLOWS.map((w) => {
          const integ = integrations.find((i) => i.key === w.key);
          const last = log.find((l) => l.workflow === w.key);
          return (
            <Card key={w.key}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{w.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{w.purpose}</p>
                </div>
                <Pill tone={integ?.configured ? 'green' : 'amber'}>
                  {integ?.configured ? 'URL configured' : 'Not configured'}
                </Pill>
              </div>

              <ol className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
                {w.steps.map((s, i) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">{s}</span>
                    {i < w.steps.length - 1 && <ArrowRight className="h-3 w-3 text-slate-400" aria-hidden />}
                  </li>
                ))}
              </ol>

              <dl className="mt-4 space-y-1 text-xs text-slate-500">
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-medium text-slate-600">Credentials</dt>
                  <dd>{w.credentials}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-medium text-slate-600">Edit before use</dt>
                  <dd>{w.edit}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-medium text-slate-600">App variable</dt>
                  <dd className="font-mono">{integ?.envVar}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-24 shrink-0 font-medium text-slate-600">Last call</dt>
                  <dd>
                    {last
                      ? `${last.ok ? 'Succeeded' : 'Failed'} · ${formatDate(last.time)}${last.ms ? ` · ${last.ms} ms` : ''}`
                      : 'No calls from this browser yet'}
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => downloadFile(w.file, w.json)}
                >
                  <Download className="h-4 w-4" /> Download {w.file.replace('workflow-', '').replace('.json', '')}
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card title="How to import into n8n" className="mt-4">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Open n8n, choose Workflows, then Create workflow.</li>
          <li>Use the top-right menu (three dots), then Import from file, and pick a downloaded JSON file.</li>
          <li>
            Open the <strong>Config</strong> node and edit the values listed above. Open the HTTP Request or Email node and
            select your credential.
          </li>
          <li>Save, then switch the workflow to <strong>Active</strong> (top right).</li>
          <li>
            Copy the Production URL from the Webhook Trigger node into <code className="rounded bg-slate-100 px-1">.env</code>, then restart{' '}
            <code className="rounded bg-slate-100 px-1">npm run dev</code>.
          </li>
        </ol>
        <p className="mt-3 text-xs text-slate-500">Full step-by-step instructions are in the README.</p>
      </Card>

      <Card
        title="Recent webhook calls from this browser"
        subtitle="A real log of success and failure. Nothing is assumed."
        className="mt-4"
        action={
          log.length > 0 ? (
            <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={clearActivity}>
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          ) : undefined
        }
      >
        {log.length === 0 ? (
          <EmptyState
            icon={History}
            title="No webhook calls yet"
            description="Send a chat message or create a ticket after configuring a webhook URL."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Workflow</th>
                  <th className="py-2 pr-4">Result</th>
                  <th className="py-2">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {log.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap py-2 pr-4 text-xs text-slate-500">{formatDate(l.time)}</td>
                    <td className="py-2 pr-4">
                      <span className="inline-flex items-center gap-1.5">
                        <FileJson className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                        {WORKFLOWS.find((w) => w.key === l.workflow)?.title ?? l.workflow}
                      </span>
                    </td>
                    <td className="py-2 pr-4">
                      <Pill tone={l.ok ? 'green' : 'red'}>{l.ok ? 'OK' : 'Failed'}</Pill>
                    </td>
                    <td className="py-2 text-xs text-slate-500">
                      {l.detail}
                      {l.ms ? ` (${l.ms} ms)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
