import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';
import { systemClock } from './clock';
import { openDatabase } from './db/database';

const port = Number(process.env.PORT ?? 4000);
const databasePath = process.env.DATABASE_PATH ?? './data/events.db';
const jwtSecret = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set; using an insecure development secret.');
}

const db = openDatabase(databasePath);
const app = createApp({ db, clock: systemClock, jwtSecret, corsOrigin: process.env.CORS_ORIGIN });

// Optional: serve the built React app (frontend/dist) from the same process,
// so the whole system can run or be deployed as a single service.
const webDist = process.env.WEB_DIST && path.resolve(process.env.WEB_DIST);
if (webDist && fs.existsSync(path.join(webDist, 'index.html'))) {
  app.use(express.static(webDist));
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
  console.log(`Serving frontend from ${webDist}`);
}

app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port} (db: ${databasePath})`);
});
