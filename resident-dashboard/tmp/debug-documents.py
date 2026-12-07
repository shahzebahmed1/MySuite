import subprocess, time, os
from playwright.sync_api import sync_playwright

env = dict(os.environ, PORT='5183')
srv = subprocess.Popen(['node', 'server.mjs', '--no-open'], env=env, stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel='chrome', timeout=15000)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.set_default_timeout(5000)
        page.on('pageerror', lambda e: print('PAGEERROR', e))
        page.on('console', lambda m: print('CONSOLE', m.type, m.text) if m.type == 'error' else None)
        page.goto('http://127.0.0.1:5183/resident/documents.html')
        page.wait_for_timeout(1500)
        print('folders', page.locator('.drive-folder').count(), 'files', page.locator('.drive-file').count())
        page.screenshot(path='tmp/documents-grid.png', full_page=True)
        browser.close()
finally:
    srv.kill()
