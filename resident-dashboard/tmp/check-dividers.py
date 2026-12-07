import subprocess, time, os
from playwright.sync_api import sync_playwright

srv = subprocess.Popen(['node', 'server.mjs', '--no-open'], env=dict(os.environ, PORT='5185'), stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel='chrome', timeout=15000)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:5185/resident/')
        page.wait_for_timeout(400)
        page.screenshot(path='tmp/divider-home.png')
        page.goto('http://127.0.0.1:5185/resident/events.html')
        page.wait_for_timeout(400)
        page.screenshot(path='tmp/divider-events.png')
        page.set_viewport_size({'width': 390, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert not errors, errors
        print('Passed')
        browser.close()
finally:
    srv.kill()
