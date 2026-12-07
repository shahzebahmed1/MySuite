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
        page.goto('http://127.0.0.1:5185/resident/events.html')
        page.wait_for_timeout(400)
        print(page.evaluate('''() => {
          const r = s => document.querySelector(s).getBoundingClientRect();
          return { searchLeft: r('[data-topbar="search"]').left, h1Top: r('.topbar-page-copy h1').top, accTop: r('.home-topbar-account').top };
        }'''))
        page.screenshot(path='tmp/events-topbar-reverted.png')
        assert not errors, errors
        browser.close()
finally:
    srv.kill()
