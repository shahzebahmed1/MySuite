// Explicit, local-only reset. Keep the previous database as a restorable backup.
import { renameSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { seed } from './seed.mjs';
const database = new URL('../prisma/mysuite.db', import.meta.url);
const backup = new URL('mysuite.db.' + Date.now() + '.backup', database);
if (!process.argv.includes('--archive')) throw Error('Stop the server, then run npm run reset-demo.');
renameSync(database, backup);
console.log('Previous demo saved at', backup.pathname);
await import('./setup.mjs');
const db = new PrismaClient();
await seed(db);
await db.$disconnect();
