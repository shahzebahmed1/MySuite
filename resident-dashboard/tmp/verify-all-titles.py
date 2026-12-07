import http.server
import threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

PAGES = [
    'resident/my-account.html',
    'resident/payments.html',
    'resident/documents.html',
    'resident/announcements.html',
    'resident/events.html',
    'resident/packages.html',
    'resident/contact-directory.html',
    'resident/amenities.html',
    'resident/service-requests.html',
    'resident/long-term-absence.html',
    'resident/daily-log.html',
    'resident/maintenance.html',
]

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    checked = []
    for path in PAGES:
        page.goto(f'http://127.0.0.1:{port}/{path}', wait_until='networkidle')
        h1 = page.locator('.home-topbar.is-page-header .topbar-page-copy h1')
        if h1.count() and h1.is_visible():
            styles = h1.evaluate('el => ({ size: getComputedStyle(el).fontSize, weight: getComputedStyle(el).fontWeight })')
            assert styles['size'] == '32px', f'{path}: expected 32px, got {styles["size"]}'
            assert int(styles['weight']) >= 700, f'{path}: expected bold (>=700), got {styles["weight"]}'
            checked.append(path)
        if path == 'resident/my-account.html':
            page.screenshot(path='tmp/verify-my-account.png')

    assert not errors, errors
    browser.close()
httpd.shutdown()
print(f'Verified {len(checked)} resident pages with 32px bold titles:', checked)
