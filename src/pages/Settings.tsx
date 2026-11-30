import { useState } from 'react';
import { CheckCircle2, Download, PlugZap, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { describeUrl, getIntegrations, type IntegrationInfo } from '../config';
import { useTickets } from '../context/TicketContext';
import { classifyTicket, sendChatMessage } from '../lib/api';
import { clearActivity } from '../lib/activityLog';
import { downloadFile } from '../lib/format';
import { Card, PageHeader, Pill, Spinner } from '../components/ui';

type TestState = { status: 'idle' } | { status: 'running' } | { status: 'ok'; text: string } | { status: 'fail'; text: string };

export default function Settings() {
  const { tickets, resetDemoData, clearAll } = useTickets();
  const integrations = getIntegrations();
  const [tests, setTests] = useState<Record<string, TestState>>({});
  const [notice, setNotice] = useState<string | null>(null);

  async function runTest(i: IntegrationInfo) {
    setTests((t) => ({ ...t, [i.key]: { status: 'running' } }));
    const started = performance.now();
    try {
      let text: string;
      if (i.key === 'chat') {
        const reply = await sendChatMessage('Connection test from SupportFlow settings.', [], 'settings-test');
        text = `Reply received: "${reply.slice(0, 90)}${reply.length > 90 ? '…' : ''}"`;
      } else {
        const r = await classifyTicket({
          customerName: 'Test User',
          customerEmail: 'test@example.com',
          subject: 'Connection test',
          description: 'This is a connection test sent from the SupportFlow settings page.',
          test: true,
        });
        text = `Classified as ${r.category} / ${r.priority} / ${r.sentiment}`;
      }
      const ms = Math.round(performance.now() - started);
      setTests((t) => ({ ...t, [i.key]: { status: 'ok', text: `${text} (${ms} ms)` } }));
    } catch (err) {
      setTests((t) => ({
        ...t,
        [i.key]: { status: 'fail', text: err instanceof Error ? err.message : 'Test failed' },
      }));
    }
  }

  async function confirmAnd(message: string, action: () => Promise<void>, done: string) {
    if (!window.confirm(message)) return;
    await action();
    setNotice(done);
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Integration status and data management" />

      <Card
        title="n8n webhook integration"
        subtitle="URLs are read from environment variables at startup. Edit .env and restart the dev server to change them."
      >
        <ul className="divide-y divide-slate-100">
          {integrations.map((i) => {
            const test = tests[i.key] ?? { status: 'idle' };
            const testable = i.configured && (i.key === 'chat' || i.key === 'ticket');
            return (
              <li key={i.key} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                      {i.configured ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden />
                      ) : (
                        <XCircle className="h-4 w-4 text-slate-300" aria-hidden />
                      )}
                      {i.label}
                      <Pill tone={i.required ? 'violet' : 'slate'}>{i.required ? 'Required for AI' : 'Optional'}</Pill>
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500">{i.envVar}</p>
                    <p className="text-xs text-slate-500">
                      {i.configured ? `Configured: ${describeUrl(i.url)}` : 'Not configured. The app uses demo fallbacks or skips this step.'}
                    </p>
                    <p className="text-xs text-slate-400">{i.workflow}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Pill tone={i.configured ? 'green' : 'amber'}>{i.configured ? 'Configured' : 'Not configured'}</Pill>
                    {testable && (
                      <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => void runTest(i)} disabled={test.status === 'running'}>
                        {test.status === 'running' ? <Spinner className="h-3.5 w-3.5" /> : <PlugZap className="h-3.5 w-3.5" />}
                        Test connection
                      </button>
                    )}
                  </div>
                </div>
                {test.status === 'ok' && <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">Success. {test.text}</p>}
                {test.status === 'fail' && <p className="mt-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">Failed. {test.text}</p>}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          Notification workflows (B and C) are not tested here because a test would send real email. Create a ticket instead
          and check the Automations section of the ticket details.
        </p>
      </Card>

      <Card title="Data management" subtitle={`${tickets.length} tickets stored in this browser (LocalStorage)`} className="mt-4">
        {notice && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => downloadFile('supportflow-tickets.json', JSON.stringify(tickets, null, 2))}
            disabled={tickets.length === 0}
          >
            <Download className="h-4 w-4" /> Export tickets (JSON)
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              void confirmAnd(
                'Replace all tickets with the sample data? Your own tickets will be lost.',
                resetDemoData,
                'Sample data restored.',
              )
            }
          >
            <RotateCcw className="h-4 w-4" /> Reset to sample data
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => void confirmAnd('Delete ALL tickets? This cannot be undone.', clearAll, 'All tickets deleted.')}
            disabled={tickets.length === 0}
          >
            <Trash2 className="h-4 w-4" /> Delete all tickets
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              clearActivity();
              setNotice('Webhook activity log cleared.');
            }}
          >
            Clear webhook log
          </button>
        </div>
      </Card>

      <Card title="Security notes" className="mt-4">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Every VITE_* variable is visible in the browser. Never put API keys there.</li>
          <li>The LLM API key and SMTP credentials are stored only inside n8n credentials.</li>
          <li>Webhook URLs are not authenticated in this MVP. Before going public, add a secret header check in n8n and a server-side proxy.</li>
        </ul>
      </Card>
    </>
  );
}
