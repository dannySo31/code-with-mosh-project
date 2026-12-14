import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

// Bun loads DATABASE_URL from .env automatically.
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set. Copy server/.env.example to server/.env.');
}

// Prisma 7 connects through a driver adapter; for Postgres that's PrismaPg.
const adapter = new PrismaPg({ connectionString });

export const prisma = new PrismaClient({ adapter });

/** Throws if the database can't be reached. */
export async function checkDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
