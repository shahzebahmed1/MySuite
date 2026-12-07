import http.server
import socketserver
import threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

httpd = socketserver.TCPServer(('127.0.0.1', 0), Handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/resident/index.html', wait_until='networkidle')
    page.locator('label', has_text='Option 2').click()
    page.wait_for_timeout(300)
    boxes = page.evaluate('''() => {
      const w = document.querySelector('.hero-suite-bar').getBoundingClientRect();
      const pay = document.querySelector('.hero-payment-card').getBoundingClientRect();
      const pair = document.querySelectorAll('.hero-split-pair .alt-card');
      const ev = pair[0].getBoundingClientRect();
      const bk = pair[1].getBoundingClientRect();
      const bottom = document.querySelectorAll('.hero-two-by-two .hero-span-two');
      const sr = bottom[0].getBoundingClientRect();
      const vl = bottom[1].getBoundingClientRect();
      return {
        welcomeRight: Math.round(w.right * 100) / 100,
        eventsRight: Math.round(ev.right * 100) / 100,
        paymentsLeft: Math.round(pay.left * 100) / 100,
        bookingsLeft: Math.round(bk.left * 100) / 100,
        paymentsRight: Math.round(pay.right * 100) / 100,
        bookingsRight: Math.round(bk.right * 100) / 100,
        srTop: Math.round(sr.top * 100) / 100,
        vlTop: Math.round(vl.top * 100) / 100,
        srWidth: Math.round(sr.width * 100) / 100,
        vlWidth: Math.round(vl.width * 100) / 100,
      };
    }''')
    print('Boxes:', boxes)
    assert abs(boxes['welcomeRight'] - boxes['eventsRight']) < 0.5, boxes
    assert abs(boxes['paymentsLeft'] - boxes['bookingsLeft']) < 0.5, boxes
    assert abs(boxes['paymentsRight'] - boxes['bookingsRight']) < 0.5, boxes
    assert abs(boxes['srTop'] - boxes['vlTop']) < 0.5, boxes
    assert abs(boxes['srWidth'] - boxes['vlWidth']) < 0.5, boxes
    assert page.locator('.hero-suite-weather').count() == 0
    assert page.locator('input[value="option7"]').count() == 0
    assert not errors, errors
    page.screenshot(path='tmp/dashboard-option2-aligned.png')
    browser.close()
httpd.shutdown()
print('Verified aligned Option 2 grid with Violations!')
