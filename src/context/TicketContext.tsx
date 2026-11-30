import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildSampleTickets } from '../data/sampleTickets';
import { ticketRepository } from '../lib/storage';
import { analyzeTicket, runAutomations } from '../lib/ticketService';
import type { NewTicketInput, Status, Ticket } from '../types';

interface TicketContextValue {
  tickets: Ticket[];
  loading: boolean;
  createTicket: (input: NewTicketInput) => Promise<Ticket>;
  setStatus: (id: string, status: Status) => Promise<void>;
  deleteTicket: (id: string) => Promise<void>;
  reanalyze: (id: string) => Promise<void>;
  applyAiSuggestion: (id: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
  clearAll: () => Promise<void>;
}

const TicketContext = createContext<TicketContextValue | null>(null);

function nextTicketId(tickets: Ticket[]): string {
  const max = tickets.reduce((m, t) => {
    const n = Number(t.id.replace(/\D/g, ''));
    return Number.isFinite(n) && n > m ? n : m;
  }, 1000);
  return `TCK-${max + 1}`;
}

export function TicketProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  // The ref always holds the latest list so async flows never use stale state.
  const ref = useRef<Ticket[]>([]);

  const commit = useCallback((next: Ticket[]) => {
    ref.current = next;
    setTickets(next);
  }, []);

  useEffect(() => {
    let alive = true;
    ticketRepository.getAll().then((list) => {
      if (!alive) return;
      commit(list);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [commit]);

  const patch = useCallback(
    async (id: string, changes: Partial<Ticket>) => {
      const current = ref.current.find((t) => t.id === id);
      if (!current) return;
      const updated: Ticket = { ...current, ...changes };
      commit(ref.current.map((t) => (t.id === id ? updated : t)));
      await ticketRepository.upsert(updated);
    },
    [commit],
  );

  const createTicket = useCallback(
    async (input: NewTicketInput): Promise<Ticket> => {
      const ai = await analyzeTicket(input);
      const ticket: Ticket = {
        id: nextTicketId(ref.current),
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail.trim(),
        subject: input.subject.trim(),
        description: input.description.trim(),
        category: input.category ?? ai.category,
        priority: input.priority ?? ai.priority,
        status: 'Open',
        createdAt: new Date().toISOString(),
        ai,
        automation: {
          acknowledgement: { state: 'pending', detail: 'Sending acknowledgement…' },
          adminAlert: { state: 'pending', detail: 'Checking priority…' },
        },
      };
      commit([ticket, ...ref.current]);
      await ticketRepository.upsert(ticket);

      // Fire-and-forget: the automation result is written back when it finishes.
      void runAutomations(ticket).then((automation) => patch(ticket.id, { automation }));
      return ticket;
    },
    [commit, patch],
  );

  const setStatus = useCallback(
    async (id: string, status: Status) => {
      const current = ref.current.find((t) => t.id === id);
      if (!current) return;
      const changes: Partial<Ticket> = { status };
      if (!current.firstResponseAt && status !== 'Open') {
        changes.firstResponseAt = new Date().toISOString();
      }
      await patch(id, changes);
    },
    [patch],
  );

  const deleteTicket = useCallback(
    async (id: string) => {
      commit(ref.current.filter((t) => t.id !== id));
      await ticketRepository.remove(id);
    },
    [commit],
  );

  const reanalyze = useCallback(
    async (id: string) => {
      const current = ref.current.find((t) => t.id === id);
      if (!current) return;
      const ai = await analyzeTicket(current);
      await patch(id, { ai });
    },
    [patch],
  );

  const applyAiSuggestion = useCallback(
    async (id: string) => {
      const current = ref.current.find((t) => t.id === id);
      if (!current?.ai) return;
      await patch(id, { category: current.ai.category, priority: current.ai.priority });
    },
    [patch],
  );

  const resetDemoData = useCallback(async () => {
    const seeded = buildSampleTickets();
    commit(seeded);
    await ticketRepository.replaceAll(seeded);
  }, [commit]);

  const clearAll = useCallback(async () => {
    commit([]);
    await ticketRepository.replaceAll([]);
  }, [commit]);

  const value = useMemo<TicketContextValue>(
    () => ({
      tickets,
      loading,
      createTicket,
      setStatus,
      deleteTicket,
      reanalyze,
      applyAiSuggestion,
      resetDemoData,
      clearAll,
    }),
    [tickets, loading, createTicket, setStatus, deleteTicket, reanalyze, applyAiSuggestion, resetDemoData, clearAll],
  );

  return <TicketContext.Provider value={value}>{children}</TicketContext.Provider>;
}

export function useTickets(): TicketContextValue {
  const ctx = useContext(TicketContext);
  if (!ctx) throw new Error('useTickets must be used inside <TicketProvider>');
  return ctx;
}
