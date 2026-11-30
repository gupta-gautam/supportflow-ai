import { useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { config, isConfigured } from '../config';
import { CATEGORIES, PRIORITIES, type Category, type NewTicketInput, type Priority } from '../types';
import { cn, Spinner } from './ui';

interface Props {
  onSubmit: (input: NewTicketInput) => Promise<void>;
  onCancel: () => void;
}

type Errors = Partial<Record<'customerName' | 'customerEmail' | 'subject' | 'description', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function NewTicketForm({ onSubmit, onCancel }: Props) {
  const [customerName, setName] = useState('');
  const [customerEmail, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category | 'Auto'>('Auto');
  const [priority, setPriority] = useState<Priority | 'Auto'>('Auto');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const aiConfigured = isConfigured(config.ticketWebhookUrl);

  function validate(): Errors {
    const e: Errors = {};
    if (customerName.trim().length < 2) e.customerName = 'Enter the customer name (at least 2 characters).';
    if (!EMAIL_RE.test(customerEmail.trim())) e.customerEmail = 'Enter a valid email address.';
    if (subject.trim().length < 5) e.subject = 'Subject must be at least 5 characters.';
    else if (subject.trim().length > 120) e.subject = 'Subject must be 120 characters or fewer.';
    if (description.trim().length < 10) e.description = 'Describe the issue in at least 10 characters.';
    else if (description.trim().length > 2000) e.description = 'Description must be 2000 characters or fewer.';
    return e;
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit({
        customerName,
        customerEmail,
        subject,
        description,
        category: category === 'Auto' ? undefined : category,
        priority: priority === 'Auto' ? undefined : priority,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not create the ticket.');
      setSubmitting(false);
    }
  }

  const field = (name: keyof Errors) => cn('input', errors[name] && 'input-error');

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nt-name" className="label">
            Customer name
          </label>
          <input id="nt-name" className={field('customerName')} value={customerName} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" />
          {errors.customerName && <p className="mt-1 text-xs text-red-600">{errors.customerName}</p>}
        </div>
        <div>
          <label htmlFor="nt-email" className="label">
            Customer email
          </label>
          <input id="nt-email" type="email" className={field('customerEmail')} value={customerEmail} onChange={(e) => setEmail(e.target.value)} placeholder="jane@example.com" />
          {errors.customerEmail && <p className="mt-1 text-xs text-red-600">{errors.customerEmail}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="nt-subject" className="label">
          Subject
        </label>
        <input id="nt-subject" className={field('subject')} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary of the issue" />
        {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject}</p>}
      </div>

      <div>
        <label htmlFor="nt-desc" className="label">
          Description
        </label>
        <textarea id="nt-desc" rows={5} className={field('description')} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What happened? Include order numbers, error messages, and what you expected." />
        {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nt-cat" className="label">
            Category
          </label>
          <select id="nt-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as Category | 'Auto')}>
            <option value="Auto">Auto (AI decides)</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="nt-pri" className="label">
            Priority
          </label>
          <select id="nt-pri" className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'Auto')}>
            <option value="Auto">Auto (AI decides)</option>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" aria-hidden />
        {aiConfigured
          ? 'On submit, the ticket is sent to your n8n workflow for AI classification. If n8n fails, a clearly labelled rule-based demo fallback is used instead.'
          : 'The n8n ticket webhook is not configured, so a rule-based demo fallback (keyword matching, not AI) will classify this ticket.'}
      </p>

      {submitError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner /> Analysing…
            </>
          ) : (
            'Create ticket'
          )}
        </button>
      </div>
    </form>
  );
}
