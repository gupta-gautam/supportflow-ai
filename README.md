# SupportFlow AI

AI-powered customer support and operations MVP. React + Vite + TypeScript + Tailwind on the front, n8n for automation and AI calls, LocalStorage for data (with a swap point for Supabase).

Pages: Dashboard, Support Chat, Tickets, AI Insights, Automation Workflows, Settings.

## 1. Run the app

Requirements: Node.js 18+ (20 or 22 recommended).

```bash
npm install
cp .env.example .env     # optional: works without it in demo mode
npm run dev              # http://localhost:5173
```

Other commands: `npm run typecheck`, `npm run build`, `npm run preview`.

Without any webhook URLs the app runs in **demo mode**: sample tickets, canned chat replies, and a rule-based classifier. Every demo result is labelled in the UI.

## 2. Set up n8n

### Start n8n

```bash
docker run -it --rm -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n
# or, without Docker:
npx n8n
```

Open http://localhost:5678 and create the owner account.

### Import the workflows

Files are in `n8n/workflows/` (you can also download them from the Workflows page of the app).

| File | Workflow | Webhook path | App variable |
|---|---|---|---|
| `workflow-d-ai-chat-responder.json` | D. AI Chat Responder | `/webhook/supportflow-chat` | `VITE_N8N_CHAT_WEBHOOK_URL` |
| `workflow-a-ai-ticket-processing.json` | A. AI Ticket Processing | `/webhook/supportflow-ticket` | `VITE_N8N_TICKET_WEBHOOK_URL` |
| `workflow-b-customer-notification.json` | B. Customer Notification (optional) | `/webhook/supportflow-ticket-created` | `VITE_N8N_NOTIFY_WEBHOOK_URL` |
| `workflow-c-high-priority-alert.json` | C. High Priority Alert (optional) | `/webhook/supportflow-ticket-classified` | `VITE_N8N_ALERT_WEBHOOK_URL` |

For each file: **Workflows > Create workflow > ⋯ menu > Import from file**.

Start with **D** and **A** (the AI ones). Add B and C when you have SMTP.

### Credentials

1. **LLM API key (workflows A and D).** Create a credential of type **Header Auth**: Name `Authorization`, Value `Bearer YOUR_API_KEY`. Open the *AI Classification* / *AI Reply* node and select it.
2. **SMTP (workflows B and C).** Create an **SMTP** credential (host, port, user, password). Open the *Email Notification* / *Send Admin Notification* node and select it.

### Edit the Config node in each workflow

| Workflow | Fields |
|---|---|
| A, D | `llmApiUrl` (any OpenAI-compatible `/v1/chat/completions` endpoint), `llmModel`. D also has `companyName`. |
| B | `fromEmail` (must be allowed by your SMTP account), `companyName` |
| C | `adminEmail`, `fromEmail` |

The default `llmApiUrl` is OpenAI. Groq, OpenRouter, Together, or a local Ollama (`http://host.docker.internal:11434/v1/chat/completions`) work by changing the URL and model. The Anthropic native API is not OpenAI-compatible, so use an OpenAI-compatible gateway for Claude.

B and C refuse to send until the `CHANGE_ME` placeholders are replaced, and report the failure to the app.

### Activate and connect

1. Save each workflow and turn on the **Active** toggle (top right).
2. Open the *Webhook Trigger* node and copy the **Production URL**.
3. Put the URLs in `.env`:

```
VITE_N8N_CHAT_WEBHOOK_URL=http://localhost:5678/webhook/supportflow-chat
VITE_N8N_TICKET_WEBHOOK_URL=http://localhost:5678/webhook/supportflow-ticket
VITE_N8N_NOTIFY_WEBHOOK_URL=http://localhost:5678/webhook/supportflow-ticket-created
VITE_N8N_ALERT_WEBHOOK_URL=http://localhost:5678/webhook/supportflow-ticket-classified
```

4. Restart `npm run dev` (Vite reads env at startup).

> Test URLs (`/webhook-test/...`) only work for one call after you click *Listen for test event*. Use Production URLs.

## 3. Workflow design

```
A  Webhook -> Config -> Validate Input -> Valid? --yes--> Build AI Request -> AI Classification (HTTP) -> Structure JSON -> Respond
                                              \--no--> Respond 400 (validation errors)
B  Webhook -> Config -> Prepare Acknowledgement -> Email (SMTP) -> Respond {sent: true|false}
C  Webhook -> Config -> Priority == High? --yes--> Prepare Admin Alert -> Email (SMTP) -> Respond {alerted: true|false}
                                           \--no--> Respond {alerted: false}
D  Webhook -> Config -> Validate Input -> Valid? --yes--> Build AI Request -> AI Reply (HTTP) -> Structure Reply -> Respond {reply}
```

How the app uses them when a ticket is created:

1. App calls **A**. n8n returns `{category, priority, sentiment, suggestedResponse}`.
2. App saves the ticket, then calls **B** (acknowledgement email).
3. If the priority is High, the app also calls **C** (admin alert).

Email nodes use "continue on error", so if SMTP is missing or fails, the workflow answers `sent: false` with the error, and the ticket shows **failed**. If a workflow itself errors (for example the LLM returns invalid JSON), n8n answers HTTP 500 and the app falls back to the labelled rule-based classifier.

## 4. Test the complete demo

1. **Demo mode (no n8n).** Run `npm run dev`. Browse every page. Open Tickets, create a ticket "Charged twice for my order" with category and priority on *Auto*. The details show an amber **DEMO FALLBACK** label.
2. **Chat.** Click a suggestion chip. Reply is labelled **Demo reply**.
3. **Connect n8n workflows D and A.** Settings > **Test connection** for chat and ticket. Both should show Success.
4. **Real AI.** Send a chat message: reply is labelled **AI via n8n**. Create a ticket: the AI analysis banner turns green.
5. **Failure handling.** Stop n8n or deactivate workflow D, send a chat message. You get a red error bubble with **Retry**. Create a ticket: it is still created with the amber fallback label and the failure reason.
6. **Notifications.** Connect B and C with SMTP, create a ticket mentioning "urgent, production is down". The ticket's Automations section shows the email results. Without SMTP it shows **failed** with the reason.
7. **Insights and Dashboard.** Create several tickets and change statuses; the charts and counts update. Workflows > *Recent webhook calls* lists every call with its real result.

## 5. What is real and what is simulated

| Feature | Status |
|---|---|
| Ticket create / view / update status / search / filter / delete, LocalStorage persistence | Real |
| Form validation | Real |
| Dashboard counts, 14-day chart, category distribution | Real, computed from stored tickets (includes sample tickets) |
| Average response time | Real calculation (creation to first status change). Sample tickets contribute demo values, shown with a **Demo** badge |
| Chat and ticket AI via n8n | Real LLM call, only when workflows are configured and running |
| Demo chat replies and demo ticket classification | Simulated: keyword rules, always labelled |
| Sample tickets (14) | Simulated data, labelled **Sample** |
| Acknowledgement and admin alert emails | Real only if n8n has working SMTP. Otherwise reported as skipped or failed, never as sent |
| AI Insights: category, priority, sentiment charts | Real aggregation of ticket data |
| AI Insights: common issues and improvement suggestions | Rule-based (keyword and threshold logic), **not** generated by an LLM |
| Authentication, multi-user, server-side storage | Not included |

## 6. Security notes

- Every `VITE_*` variable is public in the browser bundle. Keep API keys out of `.env`; they live in n8n credentials only.
- The webhooks are unauthenticated in this MVP. Before exposing publicly, add a shared-secret header check in n8n and put the app behind a proxy.
- Webhook CORS is set to `*` in the provided workflows for local development. Restrict `allowedOrigins` in the Webhook nodes for production.
- Ticket text is treated as untrusted in the LLM prompts, and email headers are sanitised.

## 7. Moving to Supabase later

All persistence goes through `TicketRepository` in `src/lib/storage.ts` (`getAll`, `upsert`, `remove`, `replaceAll`). Implement it with `supabase-js` against a `tickets` table and change the one `ticketRepository` export. Pages and components do not change.

## 8. Project structure

```
src/
  config.ts              central env/webhook configuration
  types.ts               domain types
  context/               TicketContext (state + actions)
  lib/                   api (n8n client), ticketService, fallback (demo rules),
                         analytics, storage (repository), activityLog
  data/sampleTickets.ts  demo data
  components/            Layout, ui, charts, NewTicketForm, TicketDetails
  pages/                 Dashboard, Chat, Tickets, Insights, Workflows, Settings
n8n/
  workflows/*.json       importable workflows
  generate-workflows.mjs source for the JSON (npm run n8n:generate)
```

## 9. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| "Could not reach n8n" | n8n not running, wrong URL, or browser blocked by CORS. Check the URL and that the workflow is Active. |
| HTTP 404 | Workflow inactive, or you used the `/webhook-test/` URL. |
| HTTP 500 | A node failed. Open n8n **Executions** and see which one (usually the LLM credential or model name). |
| Ticket shows demo fallback despite configured n8n | Read the note under the banner. It contains the exact n8n error. |
| Env changes ignored | Restart `npm run dev`. |
| Using Docker and Ollama | Use `host.docker.internal` instead of `localhost` in `llmApiUrl`. |
