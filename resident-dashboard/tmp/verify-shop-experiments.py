import http.server
import socketserver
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
    page.locator('label', has_text='Option 2').click()
    page.wait_for_timeout(200)

    # 1. Banner
    page.locator('input[name="shop-placement"][value="banner"]').locator('..').click()
    page.wait_for_timeout(200)
    assert page.locator('.hero-shop-banner').is_visible()
    page.screenshot(path='tmp/shop-banner.png')

    # 2. Split
    page.locator('input[name="shop-placement"][value="split"]').locator('..').click()
    page.wait_for_timeout(200)
    assert page.locator('.hero-shop-split-card').is_visible()
    assert not page.locator('.hero-shop-banner').is_visible()
    page.screenshot(path='tmp/shop-split.png')

    # 3. Hero
    page.locator('input[name="shop-placement"][value="hero"]').locator('..').click()
    page.wait_for_timeout(200)
    assert page.locator('.hero-shop-pill').is_visible()
    assert not page.locator('.hero-shop-split-card').is_visible()

    # 4. Sidebar
    page.locator('input[name="shop-placement"][value="sidebar"]').locator('..').click()
    page.wait_for_timeout(200)
    assert page.locator('.nav-shop-item').is_visible()
    page.locator('.nav-shop-item').click()
    page.wait_for_timeout(150)
    assert 'Fobs & essentials' in page.locator('#modal-title').inner_text()
    page.locator('[data-action="close-modal"]').click()

    # 5. Off
    page.locator('input[name="shop-placement"][value="off"]').locator('..').click()
    page.wait_for_timeout(200)
    assert not page.locator('.hero-shop-banner').is_visible()
    assert not page.locator('.hero-shop-pill').is_visible()
    assert not page.locator('.nav-shop-item').is_visible()

    assert not errors, errors
    browser.close()
httpd.shutdown()
print('Verified all 5 Browse Shop experiment placements!')
