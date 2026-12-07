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

    opt1_sb = page.evaluate('''() => {
      const cs = getComputedStyle(document.querySelector('.sidebar'));
      return { bg: cs.backgroundColor, radius: cs.borderRadius };
    }''')

    page.locator('label', has_text='Option 7').click()
    page.wait_for_timeout(300)
    opt7 = page.evaluate('''() => {
      const cs = getComputedStyle(document.querySelector('.sidebar'));
      return {
        bg: cs.backgroundColor,
        radius: cs.borderRadius,
        headingDisplay: getComputedStyle(document.querySelector('.topbar-heading')).display,
        hasHero: !!document.querySelector('.hero-suite-bar'),
        hasPayments: !!document.querySelector('.hero-payment-card')
      };
    }''')
    print('opt1_sb:', opt1_sb, 'opt7:', opt7)
    assert opt1_sb == {'bg': opt7['bg'], 'radius': opt7['radius']}, (opt1_sb, opt7)
    assert opt7['headingDisplay'] == 'none', opt7
    assert opt7['hasHero'] and opt7['hasPayments'], opt7
    assert not errors, errors
    page.screenshot(path='tmp/dashboard-option7-sidebar1.png')
    browser.close()
httpd.shutdown()
print('Verified Option 7!')
