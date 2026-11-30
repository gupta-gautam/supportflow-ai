import type { Category, Priority, Sentiment, Status, Ticket } from '../types';
import { suggestedReply } from '../lib/fallback';

type Row = {
  n: number;
  ago: [days: number, hours: number];
  name: string;
  email: string;
  subject: string;
  description: string;
  category: Category;
  priority: Priority;
  status: Status;
  sentiment: Sentiment;
  /** minutes until first response, if the ticket has been handled */
  resp?: number;
};

const ROWS: Row[] = [
  { n: 1001, ago: [0, 2], name: 'Maria Gonzalez', email: 'maria.gonzalez@example.com', subject: 'Charged twice for order #4821', description: 'I was charged twice for my order #4821 yesterday. Both payments show on my card statement. Please refund the duplicate charge as soon as possible.', category: 'Billing', priority: 'High', status: 'Open', sentiment: 'Negative' },
  { n: 1002, ago: [0, 5], name: 'Liam Chen', email: 'liam.chen@example.com', subject: 'Cannot log in after password reset', description: 'I reset my password but the new one is rejected on the sign in page. I tried three times and now I am not sure if my account is locked.', category: 'Account', priority: 'Medium', status: 'Open', sentiment: 'Neutral' },
  { n: 1003, ago: [1, 3], name: 'Aisha Khan', email: 'aisha.khan@example.com', subject: 'App crashes when uploading product photos', description: 'The app crashes every time I upload more than two product photos. It started after the last update and blocks my whole catalogue work.', category: 'Technical', priority: 'High', status: 'In Progress', sentiment: 'Negative', resp: 18 },
  { n: 1004, ago: [1, 9], name: 'Tom Becker', email: 'tom.becker@example.com', subject: 'Question about annual plan pricing', description: 'I am wondering whether the annual plan includes the analytics add-on, or if that is billed separately. Thanks in advance.', category: 'General', priority: 'Low', status: 'Open', sentiment: 'Neutral' },
  { n: 1005, ago: [2, 4], name: 'Sofia Rossi', email: 'sofia.rossi@example.com', subject: 'Need invoice with VAT number', description: 'Please send me a copy of last month invoice including our company VAT number. Our accounting team needs it for the quarterly report.', category: 'Billing', priority: 'Medium', status: 'Resolved', sentiment: 'Neutral', resp: 45 },
  { n: 1006, ago: [3, 1], name: 'Daniel Okafor', email: 'daniel.okafor@example.com', subject: 'Dashboard loads very slowly', description: 'Since Monday the dashboard takes more than 30 seconds to load. This is frustrating because my team uses it all day.', category: 'Technical', priority: 'Medium', status: 'In Progress', sentiment: 'Negative', resp: 62 },
  { n: 1007, ago: [3, 8], name: 'Emily Carter', email: 'emily.carter@example.com', subject: 'Thanks for the quick fix!', description: 'Just wanted to say thank you. The sync issue was fixed within an hour and everything works great now. Very helpful team.', category: 'General', priority: 'Low', status: 'Closed', sentiment: 'Positive', resp: 12 },
  { n: 1008, ago: [4, 6], name: 'Hiro Tanaka', email: 'hiro.tanaka@example.com', subject: 'Change email address on my account', description: 'I would like to change the email address on my account to my new work address. How can I do this?', category: 'Account', priority: 'Low', status: 'Resolved', sentiment: 'Neutral', resp: 30 },
  { n: 1009, ago: [5, 2], name: 'Priya Nair', email: 'priya.nair@example.com', subject: 'Refund not received after 10 days', description: 'My refund was approved 10 days ago but I have still not received the money. This is unacceptable, please check what is going on.', category: 'Billing', priority: 'High', status: 'Open', sentiment: 'Negative' },
  { n: 1010, ago: [6, 5], name: 'Lucas Martin', email: 'lucas.martin@example.com', subject: 'API returns 500 error on checkout', description: 'Our production checkout calls to your API return a 500 error since this morning. Customers cannot pay. This is critical.', category: 'Technical', priority: 'High', status: 'Resolved', sentiment: 'Negative', resp: 9 },
  { n: 1011, ago: [7, 7], name: 'Hannah Müller', email: 'hannah.mueller@example.com', subject: 'Feature request: dark mode and CSV export', description: 'Love the product! It would be great to have a dark mode and a CSV export for the reports page. Any plans for that?', category: 'General', priority: 'Low', status: 'Open', sentiment: 'Positive' },
  { n: 1012, ago: [8, 3], name: 'Omar Haddad', email: 'omar.haddad@example.com', subject: 'Account locked after too many attempts', description: 'My account got locked after failed login attempts and the unlock email never arrived. I need access urgently for a client demo.', category: 'Account', priority: 'High', status: 'Resolved', sentiment: 'Negative', resp: 21 },
  { n: 1013, ago: [10, 4], name: 'Chloe Dubois', email: 'chloe.dubois@example.com', subject: 'Subscription renewed after I cancelled', description: 'I cancelled my subscription two weeks ago but it renewed again today. Please cancel it and refund the renewal charge.', category: 'Billing', priority: 'Medium', status: 'Resolved', sentiment: 'Negative', resp: 75 },
  { n: 1014, ago: [12, 2], name: 'Noah Williams', email: 'noah.williams@example.com', subject: 'Where is my package? Tracking has not updated', description: 'My package tracking has not updated for five days. Can you tell me where my delivery is and when it will arrive?', category: 'General', priority: 'Medium', status: 'Closed', sentiment: 'Neutral', resp: 50 },
];

export function buildSampleTickets(nowMs: number = Date.now()): Ticket[] {
  return ROWS.map((r) => {
    const created = nowMs - (r.ago[0] * 24 + r.ago[1]) * 3_600_000;
    const createdAt = new Date(created).toISOString();
    return {
      id: `TCK-${r.n}`,
      customerName: r.name,
      customerEmail: r.email,
      subject: r.subject,
      description: r.description,
      category: r.category,
      priority: r.priority,
      status: r.status,
      createdAt,
      firstResponseAt:
        r.resp !== undefined ? new Date(created + r.resp * 60_000).toISOString() : undefined,
      isSample: true,
      ai: {
        category: r.category,
        priority: r.priority,
        sentiment: r.sentiment,
        suggestedResponse: suggestedReply(r.category, r.name),
        source: 'sample',
        analyzedAt: createdAt,
        note: 'Pre-generated sample data. Not produced by an AI model.',
      },
      automation: {
        acknowledgement: { state: 'skipped', detail: 'Sample ticket. No email was sent.' },
        adminAlert: { state: 'skipped', detail: 'Sample ticket. No alert was sent.' },
      },
    } satisfies Ticket;
  });
}
