import express from 'express';
import cors from 'cors';
import { createRestaurantDb } from './store/restaurant-db.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createTablesRouter } from './routes/tables.routes.js';
import { createReservationsRouter } from './routes/reservations.routes.js';
import { createMenuRouter } from './routes/menu.routes.js';
import { createOrdersRouter } from './routes/orders.routes.js';

export function createServerApp({ dbFilePath = null, db: providedDb = null, dbMode = 'json' } = {}) {
  const app = express();
  const db = providedDb || createRestaurantDb(dbFilePath);

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'blessed-bites-server', database: dbMode });
  });

  app.get('/api/state', async (_req, res, next) => {
    try {
      res.json(await db.getSnapshot());
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/profile', async (req, res, next) => {
    try {
      const result = await db.updateProfile(req.body || {});
      res.json({ profile: result.profile, state: result.state });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/reset', async (_req, res, next) => {
    try {
      res.json({ state: await db.resetDemoData() });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/tables', createTablesRouter(db));
  app.use('/api/reservations', createReservationsRouter(db));
  app.use('/api/menu', createMenuRouter(db));
  app.use('/api/orders', createOrdersRouter(db));

  app.use((err, _req, res, _next) => {
    console.error('[server error]', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return { app, db };
}
