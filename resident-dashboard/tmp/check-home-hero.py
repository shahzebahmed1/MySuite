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
    assert page.locator('.sidebar-tools').count() == 0
    assert page.locator('.hero-suite-bar').is_visible()
    page.screenshot(path='tmp/home-permanent.png')
    assert not errors, errors
    browser.close()
httpd.shutdown()
print('Verified permanent Home dashboard!')
