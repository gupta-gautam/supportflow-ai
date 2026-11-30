import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Inbox, Plus, Search, SearchX } from 'lucide-react';
import { useTickets } from '../context/TicketContext';
import { formatDate } from '../lib/format';
import { CATEGORIES, PRIORITIES, STATUSES, type Category, type Priority, type Status } from '../types';
import NewTicketForm from '../components/NewTicketForm';
import TicketDetails from '../components/TicketDetails';
import {
  CategoryBadge,
  EmptyState,
  Modal,
  PageHeader,
  PriorityBadge,
  Spinner,
  StatusBadge,
} from '../components/ui';

export default function Tickets() {
  const { tickets, loading, createTicket } = useTickets();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [priority, setPriority] = useState<Priority | 'All'>('All');
  const [status, setStatus] = useState<Status | 'All'>('All');
  const [creating, setCreating] = useState(params.get('new') === '1');
  const [selectedId, setSelectedId] = useState<string | null>(params.get('open'));

  // Clean one-time URL params so refresh/back does not reopen dialogs.
  useEffect(() => {
    if (params.has('new') || params.has('open')) {
      const next = new URLSearchParams(params);
      next.delete('new');
      next.delete('open');
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter(
        (t) =>
          (!q ||
            [t.id, t.customerName, t.customerEmail, t.subject, t.description].some((s) =>
              s.toLowerCase().includes(q),
            )) &&
          (category === 'All' || t.category === category) &&
          (priority === 'All' || t.priority === priority) &&
          (status === 'All' || t.status === status),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [tickets, search, category, priority, status]);

  const selected = tickets.find((t) => t.id === selectedId) ?? null;
  const closeDetails = useCallback(() => setSelectedId(null), []);
  const filtersActive = search !== '' || category !== 'All' || priority !== 'All' || status !== 'All';

  function clearFilters() {
    setSearch('');
    setCategory('All');
    setPriority('All');
    setStatus('All');
  }

  return (
    <>
      <PageHeader
        title="Tickets"
        subtitle={`${tickets.length} total · ${filtered.length} shown`}
        actions={
          <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New ticket
          </button>
        }
      />

      <div className="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            className="input pl-9"
            placeholder="Search tickets…"
            aria-label="Search tickets"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input" aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value as Category | 'All')}>
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="input" aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'All')}>
          <option value="All">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select className="input" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as Status | 'All')}>
          <option value="All">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Spinner className="mr-2" /> Loading tickets…
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No tickets yet"
            description="Create a ticket to see AI classification in action, or restore the sample data in Settings."
            action={
              <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" /> New ticket
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No tickets match your filters"
            description="Try a different search term or clear the filters."
            action={
              filtersActive ? (
                <button type="button" className="btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((t) => (
                    <tr key={t.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelectedId(t.id)}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500">{t.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{t.customerName}</p>
                        <p className="text-xs text-slate-500">{t.customerEmail}</p>
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <button
                          type="button"
                          className="truncate text-left font-medium text-slate-900 hover:text-violet-700"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(t.id);
                          }}
                        >
                          {t.subject}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <CategoryBadge value={t.category} />
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge value={t.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={t.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatDate(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((t) => (
                <li key={t.id}>
                  <button type="button" className="w-full p-4 text-left hover:bg-slate-50" onClick={() => setSelectedId(t.id)}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-slate-500">{t.id}</span>
                      <span className="text-xs text-slate-400">{formatDate(t.createdAt)}</span>
                    </div>
                    <p className="mt-1 font-medium text-slate-900">{t.subject}</p>
                    <p className="text-xs text-slate-500">{t.customerName}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <CategoryBadge value={t.category} />
                      <PriorityBadge value={t.priority} />
                      <StatusBadge value={t.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="Create ticket">
        <NewTicketForm
          onCancel={() => setCreating(false)}
          onSubmit={async (input) => {
            const created = await createTicket(input);
            setCreating(false);
            setSelectedId(created.id);
          }}
        />
      </Modal>

      <Modal open={selected !== null} onClose={closeDetails} title="Ticket details" wide>
        {selected && <TicketDetails ticket={selected} onDeleted={closeDetails} />}
      </Modal>
    </>
  );
}
