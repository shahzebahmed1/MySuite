import subprocess, time, os
from playwright.sync_api import sync_playwright, expect

srv = subprocess.Popen(['node', 'server.mjs', '--no-open'], env=dict(os.environ, PORT='5185'), stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel='chrome', timeout=15000)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.set_default_timeout(5000)
        page.goto('http://127.0.0.1:5185/resident/')
        page.wait_for_timeout(500)
        expect(page.locator('#home-brief-list > li')).to_have_count(1)
        expect(page.locator('#home-events-list > li')).to_have_count(2)
        sizes = page.evaluate('''() => ({
            feed: document.querySelector('.home-brief-feed')?.getBoundingClientRect().height,
            events: document.querySelector('.home-events-card')?.getBoundingClientRect().height
        })''')
        print('AFTER:', sizes)
        page.screenshot(path='tmp/home-after.png')
        browser.close()
finally:
    srv.kill()
