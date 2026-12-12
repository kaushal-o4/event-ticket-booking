/**
 * Seeds a demo admin, a demo user and a handful of upcoming events.
 * Safe to run more than once: existing users and event codes are skipped.
 *
 *   npm run seed
 */
import bcrypt from 'bcryptjs';
import { UserRepository } from './auth/userRepository';
import { openDatabase } from './db/database';
import { toCents, type Category } from './events/event';
import { EventRepository } from './events/eventRepository';

const db = openDatabase(process.env.DATABASE_PATH ?? './data/events.db');
const users = new UserRepository(db);
const events = new EventRepository(db);
const now = new Date();

const demoUsers = [
  { name: 'Admin', email: 'admin@example.com', password: 'admin123', role: 'admin' as const },
  { name: 'Demo User', email: 'user@example.com', password: 'user1234', role: 'user' as const },
];

for (const { password, ...user } of demoUsers) {
  if (users.findByEmail(user.email)) continue;
  users.create({ ...user, passwordHash: bcrypt.hashSync(password, 10), createdAt: now.toISOString() });
  console.log(`Created ${user.role} ${user.email} / ${password}`);
}

const inDays = (days: number, hour: number) => {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const demoEvents: Array<{
  code: string; name: string; venue: string; category: Category;
  description: string; days: number; hour: number; price: number; seats: number;
}> = [
  { code: 'SUFI-PUNE', name: 'Sufi Nights Live', venue: 'Mahalaxmi Lawns, Pune', category: 'concert', description: 'An evening of soulful Sufi and qawwali under the stars.', days: 6, hour: 19, price: 1499, seats: 250 },
  { code: 'JSCONF-BLR', name: 'JSConf India 2027', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'conference', description: 'Two tracks of talks on modern JavaScript, tooling and the web platform.', days: 12, hour: 9, price: 2999, seats: 400 },
  { code: 'IPL-MI-CSK', name: 'Mumbai vs Chennai', venue: 'Wankhede Stadium, Mumbai', category: 'sports', description: 'The classic rivalry, live from Wankhede.', days: 18, hour: 19, price: 1200, seats: 3 },
  { code: 'HAMLET-DEL', name: 'Hamlet', venue: 'Kamani Auditorium, Delhi', category: 'theatre', description: "Shakespeare's tragedy in a fresh, modern staging.", days: 9, hour: 18, price: 650, seats: 120 },
  { code: 'STANDUP-HYD', name: 'Open Mic Comedy Night', venue: 'Heart Cup Coffee, Hyderabad', category: 'comedy', description: 'Ten comics, ten minutes each. Bring your sense of humour.', days: 4, hour: 20, price: 299, seats: 0 },
  { code: 'NH7-PUNE', name: 'NH7 Weekender', venue: 'Mahalaxmi Lawns, Pune', category: 'festival', description: 'Three stages, two days, one happiest music festival.', days: 30, hour: 14, price: 3499, seats: 800 },
  { code: 'DEVFEST-MUM', name: 'DevFest Mumbai', venue: 'Jio World Centre, Mumbai', category: 'conference', description: 'Community-run developer festival with workshops on AI, Android and Cloud.', days: 22, hour: 10, price: 0, seats: 300 },
];

for (const e of demoEvents) {
  if (events.findByCode(e.code)) continue;
  events.create({
    code: e.code, name: e.name, venue: e.venue, category: e.category, description: e.description,
    startsAt: inDays(e.days, e.hour), priceCents: toCents(e.price), seatsAvailable: e.seats,
    createdAt: now.toISOString(),
  });
  console.log(`Created event ${e.code}`);
}

console.log('Seed complete.');
