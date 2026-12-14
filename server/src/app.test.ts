import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';

const allowedOrigin = 'http://localhost:5173';

// Fake database check, so these tests don't need a running database.
// Each test can swap it to simulate the database being up or down.
let databaseCheck: () => Promise<void> = async () => {};

let server: Server;
let baseUrl: string;

beforeAll(() => {
  server = createApp({
    corsOrigins: [allowedOrigin],
    checkDatabase: () => databaseCheck(),
  }).listen(0);
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://localhost:${port}`;
});

beforeEach(() => {
  databaseCheck = async () => {};
});

afterAll(() => {
  server.close();
});

describe('API', () => {
  test('GET /api/health returns ok when the database is reachable', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', database: 'ok' });
  });

  test('GET /api/health returns 503 when the database is unreachable', async () => {
    databaseCheck = async () => {
      throw new Error('connection refused');
    };
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: 'error', database: 'unreachable' });
  });

  test('unknown API routes return a JSON 404', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });
});

describe('CORS', () => {
  test('allows a listed origin, with credentials', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: allowedOrigin },
    });
    expect(res.headers.get('access-control-allow-origin')).toBe(allowedOrigin);
    expect(res.headers.get('access-control-allow-credentials')).toBe('true');
  });

  test('does not allow an unlisted origin', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://evil.example' },
    });
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  test('answers preflight requests from a listed origin', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: 'OPTIONS',
      headers: {
        Origin: allowedOrigin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe(allowedOrigin);
    expect(res.headers.get('access-control-allow-methods')).toContain('POST');
  });
});
