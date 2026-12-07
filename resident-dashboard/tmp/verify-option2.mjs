import http from 'http';
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const clean = req.url.split('?')[0];
  const filePath = path.join(process.cwd(), clean === '/' ? 'resident/index.html' : clean);
  if (!fs.existsSync(filePath)) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Content-Type', mime[path.extname(filePath)] || 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/resident/index.html`, { waitUntil: 'networkidle' });
  await page.locator('label:has-text("Option 2")').click();
  await page.waitForTimeout(300);
  const boxes = await page.evaluate(() => {
    const w = document.querySelector('.hero-suite-bar').getBoundingClientRect();
    const pay = document.querySelector('.hero-payment-card').getBoundingClientRect();
    const pair = document.querySelectorAll('.hero-split-pair .alt-card');
    const ev = pair[0].getBoundingClientRect();
    const bk = pair[1].getBoundingClientRect();
    return {
      welcomeRight: Math.round(w.right * 100) / 100,
      eventsRight: Math.round(ev.right * 100) / 100,
      paymentsLeft: Math.round(pay.left * 100) / 100,
      bookingsLeft: Math.round(bk.left * 100) / 100,
      paymentsRight: Math.round(pay.right * 100) / 100,
      bookingsRight: Math.round(bk.right * 100) / 100
    };
  });
  console.log('Boxes:', JSON.stringify(boxes));
  if (Math.abs(boxes.welcomeRight - boxes.eventsRight) > 0.5) throw new Error('welcomeRight != eventsRight');
  if (Math.abs(boxes.paymentsLeft - boxes.bookingsLeft) > 0.5) throw new Error('paymentsLeft != bookingsLeft');
  if (Math.abs(boxes.paymentsRight - boxes.bookingsRight) > 0.5) throw new Error('paymentsRight != bookingsRight');
  if (errors.length) throw new Error(errors.join('; '));
  await page.screenshot({ path: 'tmp/dashboard-option2-aligned.png' });
  await browser.close();
  server.close();
  console.log('Verified aligned Option 2 grid!');
});
