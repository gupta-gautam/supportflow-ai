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
- **Dashboard and insights:** counts