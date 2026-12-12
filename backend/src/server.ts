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

app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port} (db: ${databasePath})`);
});
