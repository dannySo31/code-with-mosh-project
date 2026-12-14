# Ticket System

AI-powered support ticket management system. See [project-scope.md](project-scope.md), [tech-stack.md](tech-stack.md) and [implementation-plan.md](implementation-plan.md).

## Structure

```
client/   React + Vite + TypeScript frontend (http://localhost:5173)
server/   Express 5 + TypeScript API on Bun (http://localhost:3000)
```

The root `package.json` defines Bun workspaces for `client` and `server`.

## Requirements

- [Bun](https://bun.com) 1.3 or later

## Getting started

```bash
bun install
cp server/.env.example server/.env
bun run dev
```

Open http://localhost:5173. The page shows the API status. In development, Vite forwards `/api` requests to the Express server.

## Scripts (run from the root)

| Command | What it does |
|---|---|
| `bun run dev` | Starts the client and server together, with reload on save |
| `bun run test` | Runs the server tests |
| `bun run typecheck` | Type-checks both workspaces |
| `bun run build` | Builds the client and type-checks the server |
