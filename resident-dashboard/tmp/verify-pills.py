import http.server
import threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/resident/index.html', wait_until='networkidle')
    page.locator('label', has_text='Option 7').click()
    page.locator('label', has_text='Full Width').click()
    page.locator('input[name="hero-bg"][value="7"]').locator('..').click()
    page.locator('label', has_text='White').click()
    page.locator('#home-hero-gradient').fill('55')
    page.locator('#home-hero-gradient').dispatch_event('input')
    page.wait_for_timeout(200)

    for key in ['welcome', 'fobs', 'parking', 'storage']:
        el = page.locator(f'[data-hero-pill="{key}"]')
        el.click()
        assert 'is-pill' in (el.get_attribute('class') or ''), key
    page.wait_for_timeout(200)
    page.screenshot(path='tmp/dashboard-pills.png')

    parking = page.locator('[data-hero-pill="parking"]')
    parking.click()
    assert 'is-pill' not in (parking.get_attribute('class') or ''), 'parking still pill'
    fobs = page.locator('[data-hero-pill="fobs"]')
    fobs.click()
    page.wait_for_timeout(150)
    align = page.evaluate('''() => {
      const w = document.querySelector('.hero-suite-welcome');
      const f = document.querySelector('[data-hero-pill="fobs"] small');
      const wr = document.createRange();
      wr.selectNodeContents(w);
      const fr = document.createRange();
      fr.selectNodeContents(f);
      return {
        welcomeTextLeft: Math.round(wr.getBoundingClientRect().left),
        fobsTextLeft: Math.round(fr.getBoundingClientRect().left),
      };
    }''')
    print('Align:', align)
    assert abs(align['welcomeTextLeft'] - align['fobsTextLeft']) <= 2, align
    assert not errors, errors
    browser.close()
httpd.shutdown()
print('Verified clickable hero pill toggles!')
