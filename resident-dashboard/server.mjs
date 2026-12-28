import { PrismaClient } from '@prisma/client';
import { spawn } from 'node:child_process';
import { createApp } from './backend/app.mjs';
import { seed } from './backend/seed.mjs';

const db = new PrismaClient();
await seed(db);
const port = Number(process.env.PORT || 5174);
const server = createApp(db).listen(port, '127.0.0.1', (error) => {
  if (error) return;

  const url = `http://127.0.0.1:${server.address().port}/resident/`;
  console.log(`MySuite: ${url}\nPress Ctrl+C to stop.`);
  if (process.argv.includes('--no-open')) return;
  const command =
    process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const browser = spawn(command, [url], { detached: true, stdio: 'ignore', windowsHide: true });
  browser.on('error', () => console.log(`Open ${url} in your browser.`));
  browser.unref();
});

server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Port ${port} is busy. Set PORT to another number and run npm start again.`
      : error.message,
  );
  process.exitCode = 1;
});
