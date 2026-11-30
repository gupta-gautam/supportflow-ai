import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Inbox, Plus, Ticket as TicketIcon } from 'lucide-react';
import { useTickets } from '../context/TicketContext';
import { avgResponseMinutes, countBy, ticketsPerDay } from '../lib/analytics';
import { CATEGORY_COLORS, STATUS_COLORS } from '../lib/colors';
import { formatDuration, timeAgo } from '../lib/format';
import { CATEGORIES, STATUSES } from '../types';
import { BarChart, DonutChart, HorizontalBars } from '../components/charts';
import {
  Card,
  CategoryBadge,
  EmptyState,
  PageHeader,
  Pill,
  PriorityBadge,
  Spinner,
  StatCard,
  StatusBadge,
} from '../components/ui';

export default function Dashboard() {
  const { tickets, loading } = useTickets();

  const data = useMemo(() => {
    const open = tickets.filter((t) => t.status === 'Open').length;
    const inProgress = tickets.filter((t) => t.status === 'In Progress').length;
    const resolved = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;
    const high = tickets.filter(
      (t) => t.priority === 'High' && (t.status === 'Open' || t.status === 'In Progress'),
    ).length;
    return {
      open,
      inProgress,
      resolved,
      high,
      avg: avgResponseMinutes(tickets),
      perDay: ticketsPerDay(tickets, 14),
      categories: countBy(tickets, CATEGORIES, (t) => t.category).map((d) => ({
        ...d,
        color: CATEGORY_COLORS[d.label],
      })),
      statuses: countBy(tickets, STATUSES, (t) => t.status).map((d) => ({
        ...d,
        color: STATUS_COLORS[d.label],
      })),
      recent: [...tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
      hasSample: tickets.some((t) => t.isSample),
    };
  }, [tickets]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Spinner className="mr-2" /> Loading tickets…
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of customer support activity"
        actions={
          <Link to="/tickets?new=1" className="btn-primary">
            <Plus className="h-4 w-4" /> New ticket
          </Link>
        }
      />

      {data.hasSample && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Sample tickets are included for demonstration. Metrics marked <strong>Demo</strong> include sample data and
          are not real measurements. You can reset or remove sample data in Settings.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total tickets" value={tickets.length} icon={TicketIcon} accent="bg-blue-50 text-blue-600" />
        <StatCard
          label="Open tickets"
          value={data.open}
          hint={`+${data.inProgress} in progress`}
          icon={Inbox}
          accent="bg-violet-50 text-violet-600"
        />
        <StatCard
          label="Resolved tickets"
          value={data.resolved}
          hint="Resolved + closed"
          icon={CheckCircle2}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="High-priority tickets"
          value={data.high}
          hint="Active (open or in progress)"
          icon={AlertTriangle}
          accent="bg-red-50 text-red-600"
        />
        <StatCard
          label="Avg. response time"
          value={data.avg.minutes === null ? 'n/a' : formatDuration(data.avg.minutes)}
          hint={data.avg.minutes === null ? 'No handled tickets yet' : 'Creation to first status change'}
          icon={Clock}
          accent="bg-amber-50 text-amber-600"
          badge={data.avg.includesSample ? <Pill tone="amber">Demo</Pill> : undefined}
        />
      </div>

      {tickets.length === 0 ? (
        <Card className="mt-6">
          <EmptyState
            icon={Inbox}
            title="No tickets yet"
            description="Create your first ticket or restore the sample data in Settings."
            action={
              <Link to="/tickets?new=1" className="btn-primary">
                <Plus className="h-4 w-4" /> New ticket
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card title="Tickets created" subtitle="Last 14 days" className="lg:col-span-2">
              <BarChart data={data.perDay} />
            </Card>
            <Card title="Category distribution" subtitle="All tickets">
              <DonutChart data={data.categories} centerLabel="tickets" />
            </Card>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card
              title="Recent customer tickets"
              className="lg:col-span-2"
              action={
                <Link to="/tickets" className="text-sm font-medium text-violet-600 hover:text-violet-700">
                  View all
                </Link>
              }
            >
              <ul className="divide-y divide-slate-100">
                {data.recent.map((t) => (
                  <li key={t.id}>
                    <Link
                      to={`/tickets?open=${t.id}`}
                      className="flex flex-col gap-2 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{t.subject}</p>
                        <p className="text-xs text-slate-500">
                          {t.id} · {t.customerName} · {timeAgo(t.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1.5">
                        <CategoryBadge value={t.category} />
                        <PriorityBadge value={t.priority} />
                        <StatusBadge value={t.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Status overview">
              <HorizontalBars data={data.statuses} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
