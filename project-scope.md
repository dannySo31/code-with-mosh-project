# AI powered ticket Management System

> This is a learning project. Student data is fake or seeded, and real email delivery is optional.

## Problem
We receive hundreds of support emails daily. Our agents manually read, classify, and respond to each ticket -  which is slow and leads to impersonal, canned responses.

## Solution
Build a ticket management system that uses AI to automatically classify, respond to, and route support tickets -  delivering faster, more personalized responses to students while freeing up agents for complex issues.

## Users and roles
- **Students** never log in. They interact only by email.
- **Agents** log in to view and reply to tickets.
- **Dispatchers** can reassign tickets between agents. Dispatcher is a separate role that can be given to an agent, so one user can have both roles.
- **Admins** manage users and admin settings. Admins create user accounts directly. Admins can't see or reassign tickets.
- A user can have any combination of roles (Agent, Dispatcher, Admin). Each role adds its own permissions.

## Core rules
- **Every ticket gets a reply**, either from the AI or from an agent.
- **The AI tries every ticket** and sends its reply automatically, without agent approval.
- If the AI can't answer well, it **hands the ticket to an agent** (see the handoff triggers).
- Student replies to an existing ticket are threaded onto that ticket, not created as new tickets.
- The AI shares information only. It never promises refunds, extensions or exceptions.

## Handoff triggers
The AI does not reply, and the ticket goes to the agent queue, when:
1. The knowledge base has no relevant answer.
2. The student asks for something only a human can approve (refund, extension, exception, account change).
3. The tone is angry or distressed, or the message mentions legal action.
4. The student explicitly asks for a human.
5. The student replies to an AI answer (for example, "that didn't help").

Handed-off tickets include the AI summary and a suggested draft reply for the agent.

## Auto-reply switch
- Admins can turn auto-replies off.
- *Assumed for v1:* one global switch (no per-category switches).
- *Assumed:* while it's off, classification and summaries still run, and every ticket goes to the agent queue with a suggested draft.

## Features
- Receive support emails and create tickets (start with a simulated email form or endpoint)
- Auto-generate human-friendly responses using a knowledge base
- Ticket list with filtering and sorting
- Ticket detail view
- AI-powered ticket classification
- AI summaries
- AI-suggested replies (for tickets handed to agents)
- User management (admin only)
- Dashboard to view and manage all tickets, with simple metrics

## Simplifications (learning project)
- No privacy or compliance work; use seeded or fake student data.
- Real inbound and outbound email is optional; start with simulated email.
- No response-time targets or escalation alerts; show how long each ticket has waited.
- Knowledge base starts as seeded FAQ articles, with no editing UI.

## Build order
1. Authentication, roles, and user management
2. Ticket creation from a simulated email, plus the ticket list and detail view
3. Agent replies and status changes
4. AI classification and summaries
5. Knowledge base, then AI replies with handoff rules
6. The auto-reply switch and a dashboard with simple metrics

## Ticket statuses
- **Open**
- **Resolved**: can be reopened (back to Open).
- **Closed**: final. If the student emails again, a new ticket is created.

Rules:
- After the AI replies, the ticket becomes **Resolved**.
- Agents mark a ticket **Resolved** with a button. Sending a reply doesn't resolve it.
- A student reply stays with its ticket. On an Open ticket, it stays with the assigned agent.
- A Resolved ticket is reopened when the student replies (it then goes to an agent, handoff trigger #5) or when an agent reopens it manually.
- A ticket becomes **Closed** in two ways:
  - An agent closes it manually.
  - It closes automatically after it has been Resolved for a number of days. Admins configure the number of days.
- When a ticket is **Closed**, the student gets an email saying so.

## Classification categories
- General question
- Technical question
- Billing question

The AI sets the category. Agents can change it.

## Tech stack
See [tech-stack.md](tech-stack.md).

## Ticket assignment
- All tickets that need an agent sit in one shared queue.
- Agents pick up tickets manually; a picked-up ticket is assigned to that agent.
- Only one agent can hold a ticket at a time. Other agents can't pick it up.
- Dispatchers can assign unclaimed tickets from the queue and reassign tickets to a different agent.
- Agents and Admins can't reassign tickets. Only Dispatchers can.
- A reopened ticket goes back to the last agent who handled it.
- A reopened ticket that the AI handled goes to the shared queue for agents.
- When an agent is deactivated, their tickets go to the shared queue.
- Agents can't release a ticket back to the queue. Only a Dispatcher can move it.

## Open questions
None at the moment.

## Dashboard
- Every user can see the dashboard. Its contents depend on the user's roles.
- Agents see their own tickets and the queue; Dispatchers see the queue and agent workload; Admins see AI and system metrics, without access to tickets.
- Users with several roles see the sections for all of them.
