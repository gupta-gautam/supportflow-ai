import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bot, RefreshCw, Send, Trash2, User } from 'lucide-react';
import { config, isConfigured } from '../config';
import { sendChatMessage } from '../lib/api';
import { demoChatReply } from '../lib/fallback';
import { uid } from '../lib/format';
import type { ChatMessage } from '../types';
import { cn, PageHeader, Pill, Spinner } from '../components/ui';

const CHAT_KEY = 'supportflow.chat.v1';
const SESSION_KEY = 'supportflow.session.v1';
const SUGGESTIONS = ['Where is my order?', 'I was charged twice', 'I forgot my password', 'The app keeps crashing'];

const welcome = (): ChatMessage => ({
  id: uid(),
  role: 'assistant',
  source: 'system',
  time: new Date().toISOString(),
  text: 'Hi! I am the SupportFlow assistant. Ask me about orders, billing, your account or technical problems.',
});

function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as ChatMessage[];
  } catch {
    /* fall through */
  }
  return [welcome()];
}

function getSessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = uid();
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return uid();
  }
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const live = isConfigured(config.chatWebhookUrl);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-100)));
    } catch {
      /* best effort */
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const deliver = useCallback(
    async (text: string, history: ChatMessage[]) => {
      setSending(true);
      const make = (source: ChatMessage['source'], body: string): ChatMessage => ({
        id: uid(),
        role: 'assistant',
        source,
        text: body,
        time: new Date().toISOString(),
      });
      try {
        if (live) {
          const past = history
            .filter((m) => m.source !== 'error' && !(m.role === 'assistant' && m.source === 'system'))
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text }));
          const reply = await sendChatMessage(text, past, getSessionId());
          setMessages((prev) => [...prev, make('n8n', reply)]);
        } else {
          // Small delay so the loading indicator is visible in demo mode.
          await new Promise((r) => setTimeout(r, 700));
          setMessages((prev) => [...prev, make('demo', demoChatReply(text))]);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        setMessages((prev) => [...prev, make('error', msg)]);
      } finally {
        setSending(false);
      }
    },
    [live],
  );

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    const userMsg: ChatMessage = {
      id: uid(),
      role: 'user',
      source: 'system',
      text: trimmed.slice(0, 2000),
      time: new Date().toISOString(),
    };
    const history = messages;
    setMessages([...history, userMsg]);
    setInput('');
    void deliver(userMsg.text, history);
  }

  function retry(errorId: string) {
    if (sending) return;
    const idx = messages.findIndex((m) => m.id === errorId);
    const lastUser = [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const history = messages.slice(0, idx - 1);
    setMessages(messages.filter((m) => m.id !== errorId));
    void deliver(lastUser.text, history);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <>
      <PageHeader
        title="Support Chat"
        subtitle="Customer-facing assistant powered by your n8n workflow"
        actions={
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              if (window.confirm('Clear the chat history?')) setMessages([welcome()]);
            }}
          >
            <Trash2 className="h-4 w-4" /> Clear chat
          </button>
        }
      />

      <div
        className={cn(
          'mb-4 flex flex-wrap items-center gap-2 rounded-lg border px-4 py-3 text-sm',
          live ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800',
        )}
      >
        {live ? (
          <span>n8n chat webhook configured. Replies come from your AI workflow.</span>
        ) : (
          <span>
            Demo mode: the n8n chat webhook is not configured, so replies are canned rule-based answers, not AI. See{' '}
            <Link to="/settings" className="font-medium underline">
              Settings
            </Link>
            .
          </span>
        )}
      </div>

      <div className="card flex h-[calc(100vh-17rem)] min-h-[420px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
          {messages.map((m) => {
            const mine = m.role === 'user';
            const isError = m.source === 'error';
            return (
              <div key={m.id} className={cn('flex gap-3', mine && 'flex-row-reverse')}>
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                    mine ? 'bg-slate-200 text-slate-600' : isError ? 'bg-red-100 text-red-600' : 'bg-gradient-to-br from-blue-600 to-violet-600 text-white',
                  )}
                >
                  {mine ? <User className="h-4 w-4" /> : isError ? <AlertCircle className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div className={cn('max-w-[80%]', mine && 'items-end text-right')}>
                  <div
                    className={cn(
                      'inline-block whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left text-sm',
                      mine
                        ? 'rounded-tr-sm bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                        : isError
                          ? 'rounded-tl-sm border border-red-200 bg-red-50 text-red-800'
                          : 'rounded-tl-sm bg-slate-100 text-slate-800',
                    )}
                  >
                    {isError && <strong className="block">Could not get an AI reply</strong>}
                    {m.text}
                  </div>
                  <div className={cn('mt-1 flex items-center gap-2 text-[11px] text-slate-400', mine && 'justify-end')}>
                    <span>{clock(m.time)}</span>
                    {m.source === 'demo' && <Pill tone="amber">Demo reply</Pill>}
                    {m.source === 'n8n' && <Pill tone="green">AI via n8n</Pill>}
                    {isError && (
                      <button type="button" className="inline-flex items-center gap-1 font-medium text-red-600 hover:underline" onClick={() => retry(m.id)} disabled={sending}>
                        <RefreshCw className="h-3 w-3" /> Retry
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex gap-3" aria-label="Assistant is typing">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-200 p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={sending}
                onClick={() => send(s)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 hover:border-violet-300 hover:text-violet-700 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="flex items-end gap-2">
            <textarea
              className="input max-h-32 min-h-[44px] resize-none"
              rows={1}
              placeholder="Type your question… (Enter to send, Shift+Enter for a new line)"
              aria-label="Message"
              maxLength={2000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
            />
            <button type="submit" className="btn-primary h-11" disabled={sending || !input.trim()} aria-label="Send message">
              {sending ? <Spinner /> : <Send className="h-4 w-4" />}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
