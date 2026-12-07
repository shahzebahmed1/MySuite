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
    page.goto(f'http://127.0.0.1:{port}/resident/payments.html', wait_until='networkidle')

    assert page.locator('#pay-tabs').count() == 0
    assert page.locator('.pay-charge-row').count() >= 1
    assert '$612.00' in page.locator('#pay-total-amount').inner_text()
    page.screenshot(path='tmp/payments-page.png')

    # Switch payment method to Visa to verify fee calculation updates total
    page.locator('input[name="pay-method"][value="m-visa"]').locator('..').click()
    assert '$612.00' not in page.locator('#pay-total-amount').inner_text()

    # Toggle Auto-Pay
    page.locator('#pay-toggle-autopay').click()
    assert 'Disabled' in page.locator('.pay-autopay-copy').inner_text()

    # Switch to Payment History and back
    page.locator('[data-pay-tab="history"]').click()
    assert page.locator('.pay-history-table').is_visible()
    page.screenshot(path='tmp/payments-history.png')
    page.locator('[data-pay-tab="pay"]').click()
    assert page.locator('.pay-charge-row').count() >= 1

    assert not errors, errors
    browser.close()
httpd.shutdown()
print('Verified Payments page!')
