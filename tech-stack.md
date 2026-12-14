# Tech Stack

Everything is written in TypeScript, so the project uses one language end to end.

## Overview

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite + TypeScript | Vite is the simplest way to set up a React app. |
| UI | Tailwind CSS + shadcn/ui | Ready-made tables, forms and dialogs for the ticket list and admin screens. |
| Data fetching | TanStack Query | Handles loading, caching and refreshing of ticket data. |
| Runtime and package manager | Bun | Runs TypeScript directly, manages the `client` and `server` workspaces, and runs server tests. |
| Backend | Express 5 + TypeScript, running on Bun | A separate API keeps frontend and backend concerns clearly apart. |
| Database | PostgreSQL | The data is relational: users, roles, tickets, messages, assignments. |
| ORM | Prisma | Type-safe queries and migrations. Supports pgvector if vector search is needed later. |
| Authentication | Email + password, with sessions stored in the database | Fits admin-created accounts. See below. |
| AI | Claude (Anthropic SDK) | Classification, summaries, replies and handoff decisions. |
| Background jobs | pg-boss (job queue on Postgres) | Runs AI processing and the daily auto-close job without adding Redis. |
| Email | Simulated endpoint, plus Mailpit locally | Mailpit catches outgoing emails for viewing in a browser. Postmark or SendGrid can be added later. |
| Testing | `bun test` (server) + Playwright | Unit tests for rules such as the handoff triggers; browser tests for the main flows. |
| Local setup | Docker Compose (Postgres, Mailpit) | One command starts everything the app depends on. |

## Authentication: database sessions

- Admins create user accounts directly. There is no self-signup.
- Passwords are hashed with bcrypt or argon2. Plain-text passwords are never stored.
- On login, the server creates a row in a `Session` table and sends the session ID to the browser in a cookie.
- The cookie is `HttpOnly`, `Secure` (in production) and `SameSite=Lax`, so page scripts can't read it.
- On each request, the server looks up the session ID in the database and loads the user and their roles.
- Logout deletes the session row.
- Sessions expire after a set time; expired rows are cleaned up by a background job.
- Deactivating a user deletes all of that user's sessions, so they're signed out immediately.
- Permissions are checked on the server for every request, based on the user's roles (Agent, Dispatcher, Admin). The frontend hides buttons a user can't use, but the server is what enforces it.

Suggested `Session` table:

| Column | Type | Notes |
|---|---|---|
| id | string | Random, unguessable session ID (stored in the cookie) |
| userId | foreign key | The signed-in user |
| expiresAt | timestamp | When the session stops being valid |
| createdAt | timestamp | When the user signed in |

## AI processing

- When an email arrives, the ticket is saved right away and the AI work is queued as a background job.
- If the AI provider is slow or down, tickets are still created and the job retries. If it keeps failing, the ticket goes to the agent queue, so every ticket still gets a reply.
- The AI returns structured JSON, for example `{ category, summary, shouldHandoff, handoffReason, reply }`. The application code decides what to do with it, which keeps the handoff rules testable.

## Knowledge base

- Starts as a small set of seeded FAQ articles, all included in the AI prompt. No vector search at first.
- If the knowledge base grows too large for a prompt, add embeddings with pgvector and search for the relevant articles.

## Background jobs

- AI processing for each new ticket and each student reply.
- Auto-close: daily job closes tickets that have been Resolved for longer than the admin-configured number of days, and emails the student.
- Cleanup of expired sessions.
