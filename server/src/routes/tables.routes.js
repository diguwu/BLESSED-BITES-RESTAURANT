import { Router } from 'express';

export function createTablesRouter(db) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { zone = 'All', status = 'all' } = req.query;
      const tables = await db.getTables({ zone, status });
      res.json({ tables });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const result = await db.createTable(req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.status(201).json({ table: result.table, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const result = await db.deleteTable(req.params.id);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/status', async (req, res, next) => {
    try {
      const result = await db.setTableStatus(req.params.id, req.body?.status);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ table: result.table, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
