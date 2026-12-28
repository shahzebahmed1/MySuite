// Local demo provisioning and recovery. Stop the server first so existing sessions expire.
import { PrismaClient } from '@prisma/client';
import { changeBoardManager } from './actions.mjs';

const [propertyId, current, nextId, extra] = process.argv.slice(2);
if (!propertyId || !current || !nextId || extra !== undefined) {
  console.error(
    'Usage: node backend/appoint-board-manager.mjs <property> <current-member|none> <next-member>',
  );
  process.exitCode = 1;
} else {
  const db = new PrismaClient();
  try {
    await db.$transaction((tx) =>
      changeBoardManager(tx, propertyId, current === 'none' ? '' : current, nextId, null),
    );
    console.log(`Appointed ${nextId} as manager for ${propertyId}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
