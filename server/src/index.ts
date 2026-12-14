import { createApp } from './app.ts';

// Bun loads variables from .env automatically.
const port = Number(process.env.PORT ?? 3000);

// Comma-separated list of allowed browser origins.
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = createApp({ corsOrigins });

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`CORS allowed origins: ${corsOrigins.join(', ')}`);
});
