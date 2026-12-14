# Implementation Plan

Based on [project-scope.md](project-scope.md) and [tech-stack.md](tech-stack.md).

**How this plan is organized**

- **Phase:** a stage of the build. Each phase ends with something that works end to end.
- **Epic:** a large area of work.
- **Feature:** a piece a user can see or use.
- **Requirements:** what must be true when the feature is done (acceptance criteria).
- **Tasks:** the concrete steps to build it.

Task IDs follow the pattern `P<phase>-<epic>.<feature>.<task>`, for example `P1-E2.1.3`.

---

## Phase overview

| Phase | Goal | Result at the end |
|---|---|---|
| 0 | Project setup | Frontend, backend, database and Mailpit run locally with one command |
| 1 | Authentication and users | Admins create users; users log in with roles |
| 2 | Tickets | Simulated emails become tickets; agents can browse them |
| 3 | Agent workflow | Agents pick up, reply to, resolve and close tickets; dispatchers assign |
| 4 | AI classification and summaries | Every ticket gets a category and summary |
| 5 | AI replies and handoff | The AI answers tickets from the knowledge base or hands them off |
| 6 | Admin settings, automation and dashboard | Auto-reply switch, auto-close and metrics |
| 7 | Hardening (optional) | End-to-end tests, real email provider, polish |

---

## Data model

Built up across phases. Listed here so the whole shape is visible.

| Table | Key fields |
|---|---|
| `User` | id, name, email, passwordHash, isActive, createdAt |
| `UserRole` | userId, role (`AGENT`, `DISPATCHER`, `ADMIN`) — a user can have several |
| `Session` | id, userId, expiresAt, createdAt |
| `Ticket` | id, subject, studentEmail, studentName, status (`OPEN`, `RESOLVED`, `CLOSED`), category (`GENERAL`, `TECHNICAL`, `BILLING`), summary, assigneeId, lastAgentId, needsAgent, handoffReason, aiDraft, aiStatus, createdAt, resolvedAt, closedAt |
| `Message` | id, ticketId, direction (`INBOUND`, `OUTBOUND`), authorType (`STUDENT`, `AGENT`, `AI`, `SYSTEM`), authorUserId, body, emailMessageId, inReplyTo, createdAt |
| `TicketEvent` | id, ticketId, type (created, assigned, status changed, category changed, handed off…), actorUserId, data (JSON), createdAt |
| `KnowledgeArticle` | id, title, body, category |
| `Setting` | key, value — holds `autoReplyEnabled` and `autoCloseDays` |

---

## Phase 0 — Project setup

### Epic E1: Development environment

#### Feature 1.1: Repository and tooling
**Requirements**
- One repository with `client/` (React) and `server/` (Express) folders.
- TypeScript, linting and formatting are set up in both.
- One command starts the whole app locally.

**Tasks**
- [ ] P0-E1.1.1 Create the repository with `client/` and `server/` folders and a root `README.md`.
- [ ] P0-E1.1.2 Scaffold the React app with Vite and TypeScript.
- [ ] P0-E1.1.3 Scaffold the Express server with TypeScript.
- [ ] P0-E1.1.4 Add ESLint and Prettier with shared settings.
- [ ] P0-E1.1.5 Add a root script that starts client and server together.
- [ ] P0-E1.1.6 Add a `.env.example` listing every required environment variable.

#### Feature 1.2: Local services
**Requirements**
- Postgres and Mailpit run in Docker Compose.
- The server connects to Postgres through Prisma.

**Tasks**
- [ ] P0-E1.2.1 Write `docker-compose.yml` with Postgres and Mailpit.
- [ ] P0-E1.2.2 Install Prisma and create the first migration.
- [ ] P0-E1.2.3 Add a health-check endpoint that also checks the database connection.
- [ ] P0-E1.2.4 Set up Vitest in the server, with one passing test.

#### Feature 1.3: Frontend foundation
**Requirements**
- Tailwind, shadcn/ui, React Router and TanStack Query are installed.
- The client calls the API through one shared helper that sends cookies.

**Tasks**
- [ ] P0-E1.3.1 Install and configure Tailwind and shadcn/ui.
- [ ] P0-E1.3.2 Set up React Router with a basic layout (sidebar and header).
- [ ] P0-E1.3.3 Set up TanStack Query and an API client helper.
- [ ] P0-E1.3.4 Proxy `/api` requests from Vite to the Express server.

---

## Phase 1 — Authentication and users

### Epic E2: Authentication

#### Feature 2.1: Login and logout with database sessions
**Requirements**
- Users log in with email and password.
- Passwords are hashed with bcrypt or argon2.
- Login creates a `Session` row and sets an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production).
- Logout deletes the session row and clears the cookie.
- Deactivated users can't log in.
- Login errors don't reveal whether the email exists.

**Tasks**
- [ ] P1-E2.1.1 Add `User`, `UserRole` and `Session` tables to the Prisma schema.
- [ ] P1-E2.1.2 Write password hashing and verification helpers.
- [ ] P1-E2.1.3 Build `POST /api/auth/login`.
- [ ] P1-E2.1.4 Build `POST /api/auth/logout`.
- [ ] P1-E2.1.5 Build `GET /api/auth/me`, returning the current user and roles.
- [ ] P1-E2.1.6 Write middleware that loads the session on each request and rejects expired sessions.
- [ ] P1-E2.1.7 Add rate limiting to the login endpoint.
- [ ] P1-E2.1.8 Build the login page.
- [ ] P1-E2.1.9 Redirect users who aren't logged in to the login page.
- [ ] P1-E2.1.10 Write tests for login, logout and expired sessions.

#### Feature 2.2: Role-based permissions
**Requirements**
- Roles: Agent, Dispatcher, Admin. A user can have any combination.
- Each role adds only its own permissions.
- The server checks permissions on every request. The frontend hides actions the user can't take.

**Tasks**
- [ ] P1-E2.2.1 Write a `requireRole(...)` middleware.
- [ ] P1-E2.2.2 Write a shared permissions map (role → allowed actions).
- [ ] P1-E2.2.3 Add a `useCurrentUser` hook and a `<Can>` helper to show or hide UI by role.
- [ ] P1-E2.2.4 Write tests for each role's access.

#### Feature 2.3: Seed data
**Requirements**
- A seed script creates one admin, one dispatcher, and two agents.

**Tasks**
- [ ] P1-E2.3.1 Write the seed script for users and roles.

### Epic E3: User management (Admin)

#### Feature 3.1: Create, edit and deactivate users
**Requirements**
- Only Admins can see and use user management.
- Admins create users directly with name, email, temporary password and roles.
- Admins can edit a user's name and roles.
- Admins can deactivate and reactivate users. Users are never hard-deleted.
- Deactivating a user deletes all of that user's sessions.
- Deactivating an agent moves all of that agent's tickets to the shared queue.
- The system blocks removing the Admin role from, or deactivating, the last active admin.
- Email addresses are unique.

**Tasks**
- [ ] P1-E3.1.1 Build `GET /api/users` (list) and `POST /api/users` (create).
- [ ] P1-E3.1.2 Build `PATCH /api/users/:id` for name and roles.
- [ ] P1-E3.1.3 Build deactivate and reactivate endpoints.
- [ ] P1-E3.1.4 Add the last-admin check.
- [ ] P1-E3.1.5 On deactivation, delete sessions. (Moving tickets is added in Phase 3, task P3-E6.1.8.)
- [ ] P1-E3.1.6 Build the user list page with role badges and active status.
- [ ] P1-E3.1.7 Build create and edit user forms with validation.
- [ ] P1-E3.1.8 Write tests, including the last-admin rule.

#### Feature 3.2: Change password
**Requirements**
- Users can change their own password.

**Tasks**
- [ ] P1-E3.2.1 Build `POST /api/auth/change-password`.
- [ ] P1-E3.2.2 Build a change-password form.

---

## Phase 2 — Tickets

### Epic E4: Email intake

#### Feature 4.1: Simulated inbound email
**Requirements**
- An endpoint accepts an email: sender name, sender address, subject, body, and optional `Message-ID` and `In-Reply-To` headers.
- A developer page lets you send a fake email from the browser.
- Each email is stored as an inbound `Message`.

**Tasks**
- [ ] P2-E4.1.1 Add `Ticket`, `Message` and `TicketEvent` tables.
- [ ] P2-E4.1.2 Build `POST /api/inbound-email` with input validation.
- [ ] P2-E4.1.3 Build a "Simulate email" developer page.
- [ ] P2-E4.1.4 Write a seed script with sample tickets across all categories.

#### Feature 4.2: Threading
**Requirements**
- A reply to an existing ticket attaches to that ticket instead of creating a new one.
- Matching uses the ticket number in the subject (for example `[#123]`) first, then the `In-Reply-To` header.
- A reply to an **Open** ticket attaches to it.
- A reply to a **Resolved** ticket attaches to it and reopens it (reopen rules are in Phase 3).
- A reply to a **Closed** ticket creates a new ticket.

**Tasks**
- [ ] P2-E4.2.1 Write the threading function that finds the matching ticket.
- [ ] P2-E4.2.2 Include the ticket number in the subject of all outgoing emails.
- [ ] P2-E4.2.3 Write unit tests for each threading case.

#### Feature 4.3: Outgoing email
**Requirements**
- The server sends email through SMTP. Locally, Mailpit catches it.
- Outgoing emails set `Message-ID` and `In-Reply-To` so student replies thread correctly.
- Every outgoing email is stored as an outbound `Message`.

**Tasks**
- [ ] P2-E4.3.1 Write an email-sending service with Nodemailer, pointed at Mailpit.
- [ ] P2-E4.3.2 Create simple email templates: reply, and ticket closed.
- [ ] P2-E4.3.3 Store sent emails as outbound messages.

### Epic E5: Ticket browsing

#### Feature 5.1: Ticket list
**Requirements**
- Shows subject, student, status, category, assignee, time waiting and an "AI handed off" flag.
- Filter by status, category, assignee (including "unassigned" and "mine") and handoff flag.
- Sort by created date and last updated date.
- Search by subject and student email.
- Paginated.

**Tasks**
- [ ] P2-E5.1.1 Build `GET /api/tickets` with filtering, sorting, search and pagination.
- [ ] P2-E5.1.2 Build the ticket list page using a data table.
- [ ] P2-E5.1.3 Keep filters and sorting in the URL so views can be bookmarked.
- [ ] P2-E5.1.4 Add a "Queue" view (Open, unassigned) and a "My tickets" view.

#### Feature 5.2: Ticket detail
**Requirements**
- Shows the full conversation in order, labeling each message as student, agent, AI or system.
- Shows status, category, assignee, AI summary and handoff reason.
- Shows a history of ticket events.

**Tasks**
- [ ] P2-E5.2.1 Build `GET /api/tickets/:id` with messages and events.
- [ ] P2-E5.2.2 Build the ticket detail page: conversation thread and side panel.
- [ ] P2-E5.2.3 Build the event history list.

---

## Phase 3 — Agent workflow

### Epic E6: Assignment

#### Feature 6.1: Pick up, assign and reassign
**Requirements**
- Agents pick up unassigned tickets from the queue.
- Only one agent can hold a ticket. If two agents pick up at once, one succeeds and the other sees an error.
- Agents can't release a ticket or reassign it.
- Dispatchers can assign unclaimed tickets and reassign tickets to any active agent.
- Admins can't see or reassign tickets (unless they also have the Agent or Dispatcher role).
- Every assignment change is recorded as a `TicketEvent`.

**Tasks**
- [ ] P3-E6.1.1 Build `POST /api/tickets/:id/pick-up` using a conditional update so only one agent wins.
- [ ] P3-E6.1.2 Build `POST /api/tickets/:id/assign` (Dispatcher only).
- [ ] P3-E6.1.3 Add a "Pick up" button to the list and detail pages.
- [ ] P3-E6.1.4 Add an agent picker for dispatchers.
- [ ] P3-E6.1.5 Record assignment events.
- [ ] P3-E6.1.6 Set `lastAgentId` whenever an agent replies.
- [ ] P3-E6.1.7 Write tests for the pick-up race and the role rules.
- [ ] P3-E6.1.8 On agent deactivation, unassign all of that agent's tickets back to the queue.

### Epic E7: Replies and statuses

#### Feature 7.1: Agent replies
**Requirements**
- Only the assigned agent can reply to a ticket.
- The reply is emailed to the student and stored as a message.
- If the ticket has an AI draft, the reply box starts with it, and the agent can edit it.

**Tasks**
- [ ] P3-E7.1.1 Build `POST /api/tickets/:id/replies`.
- [ ] P3-E7.1.2 Build the reply box on the ticket detail page.
- [ ] P3-E7.1.3 Prefill the reply box with the AI draft when one exists (used from Phase 5).

#### Feature 7.2: Status changes
**Requirements**
- Statuses: Open, Resolved, Closed.
- The assigned agent marks a ticket Resolved with a button. Sending a reply doesn't resolve it.
- A student reply to an Open ticket stays with that ticket and its assigned agent.
- Agents can reopen a Resolved ticket.
- Agents can close a ticket. Closing sends the student an email saying the ticket is closed.
- Closed is final. A later email from the student creates a new ticket.
- When a student replies to a Resolved ticket, it reopens and goes to:
  - the last agent who handled it, if that agent is still active, or
  - the shared queue, if the AI handled it or the last agent is deactivated.
- Every status change is recorded as a `TicketEvent`.

**Tasks**
- [ ] P3-E7.2.1 Write a ticket state machine module that allows only valid transitions.
- [ ] P3-E7.2.2 Build resolve, reopen and close endpoints.
- [ ] P3-E7.2.3 Send the "ticket closed" email on close.
- [ ] P3-E7.2.4 Apply the reopen-routing rules when a student replies.
- [ ] P3-E7.2.5 Add status action buttons to the ticket detail page.
- [ ] P3-E7.2.6 Write unit tests for every transition and the reopen routing.

#### Feature 7.3: Change category
**Requirements**
- Agents can change a ticket's category.
- The change is recorded as a `TicketEvent`.

**Tasks**
- [ ] P3-E7.3.1 Build `PATCH /api/tickets/:id/category`.
- [ ] P3-E7.3.2 Add a category dropdown to the ticket detail page.

---

## Phase 4 — AI classification and summaries

### Epic E8: AI processing pipeline

#### Feature 8.1: Background jobs
**Requirements**
- Each new ticket, and each student reply, queues an AI job.
- Ticket creation never waits for, or fails because of, the AI.
- Failed jobs retry. After the final failure, the ticket goes to the agent queue with a note that AI processing failed.

**Tasks**
- [ ] P4-E8.1.1 Install and configure pg-boss.
- [ ] P4-E8.1.2 Queue a `process-ticket` job on new tickets and student replies.
- [ ] P4-E8.1.3 Configure retries and the final-failure fallback.
- [ ] P4-E8.1.4 Show the AI processing status on the ticket (pending, done, failed).

#### Feature 8.2: Classification and summary
**Requirements**
- The AI assigns one category: General, Technical or Billing.
- The AI writes a short summary of the whole conversation.
- The AI returns structured JSON, which the server validates before saving.

**Tasks**
- [ ] P4-E8.2.1 Set up the Anthropic SDK and an API key in `.env`.
- [ ] P4-E8.2.2 Write the classification-and-summary prompt.
- [ ] P4-E8.2.3 Validate the AI response with a schema (for example Zod).
- [ ] P4-E8.2.4 Save the category and summary, and record a `TicketEvent`.
- [ ] P4-E8.2.5 Show the summary on the ticket detail page.
- [ ] P4-E8.2.6 Write tests with a mocked AI client.
- [ ] P4-E8.2.7 Test the prompt by hand on the seeded tickets and adjust it.

---

## Phase 5 — AI replies and handoff

### Epic E9: Knowledge base

#### Feature 9.1: Seeded FAQ articles
**Requirements**
- About 15–30 FAQ articles covering General, Technical and Billing topics.
- All articles fit in the AI prompt (no vector search yet).

**Tasks**
- [ ] P5-E9.1.1 Add the `KnowledgeArticle` table.
- [ ] P5-E9.1.2 Write the FAQ articles and a seed script.
- [ ] P5-E9.1.3 Build a read-only knowledge base page so agents can see what the AI knows.

### Epic E10: Automatic replies

#### Feature 10.1: Reply or hand off
**Requirements**
- The AI tries every ticket.
- It sends a reply automatically, with no approval, only when no handoff trigger applies.
- Handoff triggers:
  1. The knowledge base has no relevant answer.
  2. The student asks for something only a human can approve (refund, extension, exception, account change).
  3. The tone is angry or distressed, or the message mentions legal action.
  4. The student explicitly asks for a human.
  5. The student replies to an AI answer.
- The AI only shares information. It never promises refunds, extensions or exceptions.
- After an AI reply, the ticket becomes Resolved.
- A handed-off ticket stays Open and unassigned, with `needsAgent`, the handoff reason and a suggested draft reply.
- Every ticket gets a reply, from the AI or from an agent.

**Tasks**
- [ ] P5-E10.1.1 Extend the AI prompt to include the knowledge base and return `{ category, summary, shouldHandoff, handoffReason, reply }`.
- [ ] P5-E10.1.2 Enforce trigger #5 in code: the AI sends replies only for new tickets. For student replies, it only updates the summary and suggested draft.
- [ ] P5-E10.1.3 Send the AI reply by email and mark the ticket Resolved.
- [ ] P5-E10.1.4 On handoff, save the reason and draft and set `needsAgent`.
- [ ] P5-E10.1.5 Label AI messages clearly in the ticket thread.
- [ ] P5-E10.1.6 Show the handoff reason and draft on the ticket detail page.
- [ ] P5-E10.1.7 Write a test set of sample emails, one or more per trigger, and check the AI decides correctly.
- [ ] P5-E10.1.8 Write unit tests for the decision logic with a mocked AI client.

---

## Phase 6 — Admin settings, automation and dashboard

### Epic E11: Admin settings

#### Feature 11.1: Settings page
**Requirements**
- Only Admins can change settings.
- **Auto-reply switch:** one global on/off. When off, classification and summaries still run, and every ticket goes to the agent queue with a suggested draft.
- **Auto-close days:** the number of days a ticket can stay Resolved before it closes automatically.
- Changes are recorded with who made them.

**Tasks**
- [ ] P6-E11.1.1 Add the `Setting` table with defaults.
- [ ] P6-E11.1.2 Build `GET` and `PATCH /api/settings` (Admin only).
- [ ] P6-E11.1.3 Make the AI job check the auto-reply switch before sending.
- [ ] P6-E11.1.4 Build the settings page.

### Epic E12: Scheduled jobs

#### Feature 12.1: Auto-close
**Requirements**
- A daily job closes tickets that have been Resolved longer than the configured number of days.
- Each closed student gets the "ticket closed" email.

**Tasks**
- [ ] P6-E12.1.1 Schedule a daily auto-close job with pg-boss.
- [ ] P6-E12.1.2 Reuse the close logic from Phase 3 so the email and event are the same.
- [ ] P6-E12.1.3 Write tests for the day boundary.

#### Feature 12.2: Session cleanup
**Requirements**
- Expired sessions are deleted regularly.

**Tasks**
- [ ] P6-E12.2.1 Schedule a daily session-cleanup job.

### Epic E13: Dashboard

#### Feature 13.1: Role-based dashboard
**Requirements**
- Every user can see the dashboard. Its sections depend on the user's roles.
- A user with several roles sees the sections for all of them, each shown once.
- The server returns only the data for the user's roles.
- **Agent section:**
  - My open tickets, and how long the oldest has waited.
  - Queue size (Open, unassigned tickets).
  - Tickets I resolved this week.
- **Dispatcher section:**
  - Queue size and the oldest unassigned ticket.
  - Open tickets per agent (workload).
  - Tickets by status and category.
- **Admin section** (metrics only, no links to tickets):
  - Share of tickets the AI answered vs. handed off, and the handoff reasons.
  - Median time to first reply.
  - Tickets by status and category.
  - Whether auto-replies are on, and the auto-close setting.
  - Number of active users per role.

**Tasks**
- [ ] P6-E13.1.1 Build `GET /api/dashboard` that returns one section per role the user has.
- [ ] P6-E13.1.2 Write the queries for each section using `Ticket` and `TicketEvent` data.
- [ ] P6-E13.1.3 Build the dashboard page with stat tiles and simple charts, one block per section.
- [ ] P6-E13.1.4 Link Agent and Dispatcher tiles to the matching filtered ticket list. Admin tiles have no links.
- [ ] P6-E13.1.5 Make the dashboard the home page after login.
- [ ] P6-E13.1.6 Write tests that each role gets only its own sections.

---

## Phase 7 — Hardening (optional)

### Epic E14: Quality

#### Feature 14.1: End-to-end tests
**Requirements**
- The main flows are covered by browser tests.

**Tasks**
- [ ] P7-E14.1.1 Set up Playwright.
- [ ] P7-E14.1.2 Test: log in → simulate email → AI handles it → ticket Resolved.
- [ ] P7-E14.1.3 Test: handoff → agent picks up → replies → closes → student gets closed email.
- [ ] P7-E14.1.4 Test: dispatcher reassigns a ticket; agent cannot.
- [ ] P7-E14.1.5 Test: admin creates and deactivates a user.

#### Feature 14.2: Real email (optional)
**Requirements**
- Real inbound and outbound email through a provider such as Postmark or SendGrid.

**Tasks**
- [ ] P7-E14.2.1 Connect the provider's inbound webhook to the intake endpoint.
- [ ] P7-E14.2.2 Switch outgoing SMTP to the provider.
- [ ] P7-E14.2.3 Ignore auto-replies ("out of office") and bounces.

#### Feature 14.3: Polish
**Tasks**
- [ ] P7-E14.3.1 Add loading, empty and error states to every page.
- [ ] P7-E14.3.2 Check keyboard navigation and accessibility on the main pages.
- [ ] P7-E14.3.3 Write the README: setup, seed data and demo accounts.

---

## Confirmed decisions

1. **Who can view tickets:** users with the Agent or Dispatcher role can view all tickets. The Admin role doesn't give access to tickets.
2. **Resolving:** an agent marks a ticket Resolved with a button. Sending a reply doesn't resolve it automatically.
3. **Student replies:** a student reply stays with its ticket and its assigned agent. The AI never auto-replies to a student reply; it only updates the summary and suggested draft.

4. **Dashboard:** every user can see it. Its contents depend on the user's roles (see Feature 13.1).
