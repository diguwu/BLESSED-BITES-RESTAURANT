import { Router } from 'express';

export function createMenuRouter(db) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const snapshot = await db.getSnapshot();
      res.json({ menuItems: snapshot.menuItems });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const result = await db.createMenuItem(req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.status(201).json({ item: result.item, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const result = await db.updateMenuItem(req.params.id, req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ item: result.item, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const result = await db.deleteMenuItem(req.params.id);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
