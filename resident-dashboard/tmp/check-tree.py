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
        page.goto('http://127.0.0.1:5185/resident/documents.html')
        expect(page.locator('.drive-folder')).to_have_count(5)
        expect(page.locator('.drive-file')).to_have_count(2)
        page.locator('.drive-folder[data-folder="bylaws"]').click()
        expect(page.locator('.drive-crumb.current')).to_have_text('Bylaws & Rules')
        expect(page.locator('.drive-grid .drive-folder')).to_have_count(2)
        expect(page.locator('.drive-grid .drive-file')).to_have_count(1)
        page.screenshot(path='tmp/documents-folder-unified.png', full_page=True)
        assert not errors, errors
        print('Passed')
        browser.close()
finally:
    srv.kill()
