import cors from 'cors';
import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from 'express';

export type AppOptions = {
  /** Browser origins allowed to call the API, e.g. ['http://localhost:5173']. */
  corsOrigins: string[];
  /** Resolves if the database is reachable, rejects otherwise. */
  checkDatabase: () => Promise<void>;
};

export function createApp({ corsOrigins, checkDatabase }: AppOptions) {
  const app = express();

  // Allow only the listed origins. `credentials: true` lets the browser send
  // the session cookie on cross-origin requests.
  app.use(cors({ origin: corsOrigins, credentials: true }));
  app.use(express.json());

  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      await checkDatabase();
      res.json({ status: 'ok', database: 'ok' });
    } catch (error) {
      console.error('Database health check failed:', error);
      res.status(503).json({ status: 'error', database: 'unreachable' });
    }
  });

  // Unknown API routes return JSON instead of Express's default HTML page.
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Express 5 forwards errors from async handlers here automatically.
  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(err.status ?? 500).json({ error: 'Internal server error' });
  };
  app.use(errorHandler);

  return app;
}
