import { createApp } from './app.ts';
import { checkDatabase, prisma } from './db.ts';

// Bun loads variables from .env automatically.
const port = Number(process.env.PORT ?? 3000);

// Comma-separated list of allowed browser origins.
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = createApp({ corsOrigins, checkDatabase });

const server = app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`CORS allowed origins: ${corsOrigins.join(', ')}`);
});

// Report the database status at startup, without stopping the server if it's down.
checkDatabase()
  .then(() => console.log('Database connected'))
  .catch((error) => console.error('Database connection failed:', error.message));

// Close the server and database connections cleanly on Ctrl+C or shutdown.
async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
