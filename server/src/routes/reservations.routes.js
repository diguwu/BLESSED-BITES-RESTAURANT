import { Router } from 'express';

export function createReservationsRouter(db) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { status = 'all', date = 'all' } = req.query;
      const reservations = await db.getReservations({ status, date });
      res.json({ reservations });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const result = await db.createReservation(req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.status(201).json({ reservation: result.reservation, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const result = await db.updateReservation(req.params.id, req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ reservation: result.reservation, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/seat', async (req, res, next) => {
    try {
      const result = await db.seatReservation(req.params.id, req.body?.tableId || null);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ reservation: result.reservation, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/complete', async (req, res, next) => {
    try {
      const result = await db.completeReservation(req.params.id);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ reservation: result.reservation, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/cancel', async (req, res, next) => {
    try {
      const result = await db.cancelReservation(req.params.id);
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ reservation: result.reservation, state: result.state });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
