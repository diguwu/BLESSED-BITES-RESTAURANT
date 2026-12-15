import { Router } from 'express';

export function createOrdersRouter(db) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const snapshot = await db.getSnapshot();
      res.json({ orders: snapshot.orders });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const result = await db.createOrder(req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.status(201).json({ order: result.order, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/status', async (req, res, next) => {
    try {
      const result = await db.updateOrderStatus(req.params.id, req.body?.status);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ order: result.order, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
