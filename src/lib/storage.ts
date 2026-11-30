/**
 * Ticket persistence behind a small async interface.
 *
 * Today: LocalStorage. To move to Supabase later, implement TicketRepository
 * with supabase-js (select / upsert / delete on a `tickets` table) and change
 * the single export at the bottom. No page or component needs to change.
 */
import { buildSampleTickets } from '../data/sampleTickets';
import type { Ticket } from '../types';

export interface TicketRepository {
  getAll(): Promise<Ticket[]>;
  upsert(ticket: Ticket): Promise<void>;
  remove(id: string): Promise<void>;
  replaceAll(tickets: Ticket[]): Promise<void>;
}

const KEY = 'supportflow.tickets.v1';

function read(): Ticket[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Ticket[]) : null;
  } catch {
    return null;
  }
}

function write(tickets: Ticket[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(tickets));
  } catch (err) {
    console.error('SupportFlow: could not write tickets to LocalStorage', err);
  }
}

export const localTicketRepository: TicketRepository = {
  async getAll() {
    const existing = read();
    if (existing) return existing;
    const seeded = buildSampleTickets();
    write(seeded);
    return seeded;
  },
  async upsert(ticket) {
    const list = read() ?? [];
    const idx = list.findIndex((t) => t.id === ticket.id);
    if (idx >= 0) list[idx] = ticket;
    else list.unshift(ticket);
    write(list);
  },
  async remove(id) {
    write((read() ?? []).filter((t) => t.id !== id));
  },
  async replaceAll(tickets) {
    write(tickets);
  },
};

// Swap point for a future Supabase implementation.
export const ticketRepository: TicketRepository = localTicketRepository;
