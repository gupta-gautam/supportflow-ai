# SupportFlow AI

SupportFlow AI is a customer support web app I built to learn how to connect a React frontend with n8n workflows and an LLM. Customers can chat with an AI assistant, and support tickets get sorted automatically by category, priority and sentiment, with a suggested reply written for each one.

I started from a generated MVP and then did the real work of wiring it to n8n and a live AI model, testing each part, and fixing what broke along the way.

## Screenshots

![Dashboard](screenshots/dashboard.png)

![Support chat](screenshots/chat.png)

![Ticket analysis](screenshots/ticket-analysis.png)

## What it does

- **Support chat:** a customer types a question, the app sends it to an n8n webhook, n8n asks the AI model, and the reply shows up in the chat.
- **Ticket analysis:** when a ticket is created, the AI marks it as Billing, Technical, Account or General, sets the priority (Low, Medium, High), detects the sentiment, and drafts a reply.
- **Ticket management:** create tickets, search and filter them, change their status, delete them.
- **Dashboard and insights:** counts and charts built from the tickets.

## What is real and what is not

The chat and the ticket analysis are real. They go through n8n to an actual LLM, and I tested both end to end.

Some parts are still demo or unfinished:

- Tickets are saved in the browser's LocalStorage, so there is no database yet.
- The sample tickets and the average response time on the dashboard are demo data.
- The two email workflows (customer confirmation and high priority alert) are in the repo but I have not set up email sending yet.
- There is no login, user roles or billing. It is an MVP, not something ready for real customers.

## Tech stack

- React, Vite and TypeScript
- Tailwind CSS and Lucide icons
- n8n for the workflows (I run it locally)
- Groq's free API for the AI model (any OpenAI-compatible API should work)

## Running it locally

You need Node.js 20 or newer.

**1. Start n8n**

```bash
npx n8n
```

Wait for the line saying the editor is accessible, then open http://localhost:5678 and create an account. This only runs on your own computer.

**2. Set up the workflow in n8n**

1. Import the workflow file from `n8n/workflows/` (use the menu next to the workflow title, then Import from file).
2. In the Config nodes, set `llmApiUrl` and `llmModel` for your AI provider.
3. Create a Header Auth credential with the name `Authorization` and the value `Bearer YOUR_API_KEY`, and select it in the AI Reply and AI Classification nodes.
4. Publish the workflow and copy the two Production webhook URLs.

**3. Start the app**

```bash
npm install
cp .env.example .env
```

Put the two webhook URLs in `.env`:

```env
VITE_N8N_CHAT_WEBHOOK_URL=
VITE_N8N_TICKET_WEBHOOK_URL=
```

Then run:

```bash
npm run dev
```

and open http://localhost:5173.

The API key only lives inside n8n. Do not put it in `.env`, because Vite exposes every `VITE_` variable to the browser.

Model names on free AI platforms change often. When I first tested this, the model I picked had been shut down and n8n returned a "resource not found" error, so check your provider's current model list if you get one.

## What I want to add next

- Supabase for a real database instead of LocalStorage
- Email notifications through the two email workflows
- Login and user roles
- Support for multiple companies using the same app