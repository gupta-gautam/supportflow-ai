import type { Ticket } from '../types';

export function countBy<T extends string>(
  tickets: Ticket[],
  keys: readonly T[],
  pick: (t: Ticket) => T | undefined,
): { label: T; value: number }[] {
  return keys.map((k) => ({ label: k, value: tickets.filter((t) => pick(t) === k).length }));
}

export function ticketsPerDay(tickets: Ticket[], days = 14): { label: string; value: number }[] {
  const out: { label: string; value: number }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const start = new Date(today);
    start.setDate(today.getDate() - i);
    const end = new Date(start);
    end.setDate(start.getDate() + 1);
    const value = tickets.filter((t) => {
      const ts = new Date(t.createdAt).getTime();
      return ts >= start.getTime() && ts < end.getTime();
    }).length;
    out.push({ label: start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), value });
  }
  return out;
}

/** Average minutes from creation to first response, over tickets that have one. */
export function avgResponseMinutes(tickets: Ticket[]): { minutes: number | null; includesSample: boolean } {
  const handled = tickets.filter((t) => t.firstResponseAt);
  if (handled.length === 0) return { minutes: null, includesSample: false };
  const total = handled.reduce(
    (sum, t) =>
      sum + Math.max(0, new Date(t.firstResponseAt as string).getTime() - new Date(t.createdAt).getTime()) / 60000,
    0,
  );
  return { minutes: total / handled.length, includesSample: handled.some((t) => t.isSample) };
}

interface Topic {
  name: string;
  test: RegExp;
  suggestion: string;
}

const TOPICS: Topic[] = [
  {
    name: 'Refunds and duplicate charges',
    test: /refund|double charg|charged twice|overcharg|duplicate|renewed after/i,
    suggestion:
      'Add a self-service refund status page and an automatic duplicate-charge check at checkout to cut billing tickets.',
  },
  {
    name: 'Login and password problems',
    test: /password|log ?in|sign ?in|locked|2fa|verification/i,
    suggestion:
      'Improve the password reset email flow and unlock accounts automatically after a cooling-off period.',
  },
  {
    name: 'Slow or crashing app',
    test: /crash|slow|freez|loading|timeout|\b500\b|error|bug/i,
    suggestion:
      'Add performance monitoring and a public status page so customers see known incidents before they write in.',
  },
  {
    name: 'Shipping and delivery questions',
    test: /ship|deliver|tracking|package/i,
    suggestion: 'Send proactive tracking updates by email to reduce "where is my order" tickets.',
  },
  {
    name: 'Invoices and tax details',
    test: /invoice|receipt|\bvat\b|tax/i,
    suggestion: 'Let customers download invoices with VAT details from their account page.',
  },
  {
    name: 'Feature requests',
    test: /feature|would be great|suggest|dark mode|export|integration/i,
    suggestion: 'Publish a public roadmap and a feedback board to collect feature requests outside the ticket queue.',
  },
  {
    name: 'Account changes',
    test: /change (my )?email|delete (my )?account|update (my )?(profile|account)|username/i,
    suggestion: 'Expose email, profile and deletion settings in the account area to avoid manual requests.',
  },
];

export function commonIssues(tickets: Ticket[]): { name: string; count: number; suggestion: string }[] {
  return TOPICS.map((topic) => ({
    name: topic.name,
    suggestion: topic.suggestion,
    count: tickets.filter((t) => topic.test.test(`${t.subject} ${t.description}`)).length,
  }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function improvements(tickets: Ticket[]): { title: string; detail: string }[] {
  const out: { title: string; detail: string }[] = [];
  if (tickets.length === 0) return out;

  for (const issue of commonIssues(tickets).slice(0, 3)) {
    out.push({ title: `Reduce "${issue.name}" tickets (${issue.count})`, detail: issue.suggestion });
  }

  const activeHigh = tickets.filter(
    (t) => t.priority === 'High' && (t.status === 'Open' || t.status === 'In Progress'),
  ).length;
  if (activeHigh >= 2) {
    out.push({
      title: `Prioritise ${activeHigh} active High priority tickets`,
      detail: 'Route High priority tickets to an on-call agent and enable the admin alert workflow.',
    });
  }

  const negative = tickets.filter((t) => t.ai?.sentiment === 'Negative').length;
  const known = tickets.filter((t) => t.ai).length;
  if (known > 0 && negative / known >= 0.3) {
    out.push({
      title: `${Math.round((negative / known) * 100)}% of analysed tickets have negative sentiment`,
      detail: 'Review negative tickets weekly and follow up personally on unresolved ones.',
    });
  }

  const open = tickets.filter((t) => t.status === 'Open').length;
  if (open >= 5) {
    out.push({
      title: `${open} tickets are waiting for a first response`,
      detail: 'Consider canned replies for the most common topics, or add agent capacity on busy days.',
    });
  }
  return out.slice(0, 5);
}
