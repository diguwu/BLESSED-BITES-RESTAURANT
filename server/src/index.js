import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServerApp } from './app.js';
import { createMongoRestaurantDb } from './store/mongo-db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFilePath = path.resolve(__dirname, '../data/db.json');
const PORT = Number(process.env.PORT) || 4000;
const MONGODB_URI = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';

async function startServer() {
  let db = null;
  let dbMode = 'json-fallback';

  if (MONGODB_URI) {
    try {
      db = await createMongoRestaurantDb(MONGODB_URI);
      dbMode = 'mongodb';
      console.log('Connected to MongoDB via Mongoose.');
    } catch (err) {
      console.error('MongoDB connection failed, falling back to local JSON store:', err.message);
    }
  } else {
    console.log('MONGODB_URI not set in server/.env — running with local JSON fallback until provided.');
  }

  const { app } = createServerApp({
    dbFilePath: db ? null : dbFilePath,
    db,
    dbMode
  });

  const httpServer = app.listen(PORT, () => {
    console.log(`Blessed Bites server listening on http://localhost:${PORT} [${dbMode}]`);
  });

  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the other server process or change PORT in server/.env.`);
      process.exit(1);
    }
    throw err;
  });
}

startServer();
