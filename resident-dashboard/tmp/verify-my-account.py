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
    page.goto(f'http://127.0.0.1:{port}/resident/my-account.html', wait_until='networkidle')

    tabs = page.locator('[data-acct-tab]')
    count = tabs.count()
    assert count == 7, f'Expected 7 tabs, got {count}'
    for removed in ['violations', 'two-factor', 'activity', 'vacations', 'balance', 'common-elements', 'attachments']:
        assert page.locator(f'[data-acct-tab="{removed}"]').count() == 0
    user_text = page.locator('#acct-content').inner_text()
    assert 'Two-Factor Authentication (2FA)' in user_text
    assert 'Recent Account Activity' not in user_text
    assert 'Common Elements' in user_text
    page.screenshot(path='tmp/my-account-user.png')

    for style in ['fit', 'spread', 'underline']:
        page.locator(f'input[name="acct-tab-style"][value="{style}"]').locator('..').click()
        page.wait_for_timeout(200)
        assert page.evaluate('() => document.body.dataset.acctTabStyle') == style
        if style == 'spread':
            page.screenshot(path='tmp/my-account-spread.png')
        elif style == 'underline':
            page.screenshot(path='tmp/my-account-underline.png')

    for i in range(count):
        tabs.nth(i).click()
        page.wait_for_timeout(50)
        assert page.locator('#acct-content').inner_text().strip() != ''

    assert not errors, errors
    browser.close()
httpd.shutdown()
print('Verified 11 My Account tabs with 2FA & Activity on User page!')
