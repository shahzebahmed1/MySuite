import subprocess, time, os
from playwright.sync_api import sync_playwright, expect

srv = subprocess.Popen(['node', 'server.mjs', '--no-open'], env=dict(os.environ, PORT='5185'), stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel='chrome', timeout=15000)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:5185/resident/events.html')
        page.wait_for_timeout(500)
        print('ITEMS:', page.locator('.events-coming-item').count())
        page.screenshot(path='tmp/events-coming-up.png', full_page=True)
        if page.locator('.events-coming-item').count():
            page.locator('.events-coming-item').first.click()
            expect(page.locator('#modal')).to_be_visible()
            page.keyboard.press('Escape')
        page.get_by_role('button', name='Switch to dark mode').click()
        page.screenshot(path='tmp/events-coming-up-dark.png', full_page=True)
        page.set_viewport_size({'width': 390, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert not errors, errors
        print('Passed')
        browser.close()
finally:
    srv.kill()
