import { Router } from 'express';

export function createAuthRouter(db) {
  const router = Router();

  router.post('/login', async (req, res, next) => {
    try {
      const result = await db.login(req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.json({ user: result.user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/register', async (req, res, next) => {
    try {
      const result = await db.register(req.body || {});
      if (!result.ok) {
        return res.status(result.statusCode || 400).json({ error: result.error });
      }
      return res.status(201).json({ user: result.user });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
