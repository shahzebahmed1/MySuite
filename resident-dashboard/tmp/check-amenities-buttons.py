import subprocess, time, os
from playwright.sync_api import sync_playwright, expect

srv = subprocess.Popen(['node', 'server.mjs', '--no-open'], env=dict(os.environ, PORT='5185'), stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel='chrome', timeout=15000)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.set_default_timeout(5000)
        page.goto('http://127.0.0.1:5185/resident/amenities.html')
        expect(page.locator('#amenity-view-calendar')).to_be_visible()
        expect(page.locator('#amenity-view-bookings')).to_be_visible()
        page.screenshot(path='tmp/amenities-buttons.png')
        print('Passed')
        browser.close()
finally:
    srv.kill()
