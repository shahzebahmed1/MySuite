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
        for name in ['events', 'documents', 'packages']:
            page.goto(f'http://127.0.0.1:5185/resident/{name}.html')
            page.wait_for_timeout(300)
            box = page.evaluate('''() => {
              const r = s => document.querySelector(s)?.getBoundingClientRect();
              const h1 = r('.topbar-page-copy h1'), acc = r('.home-topbar-account'), search = r('[data-topbar="search"]'), bell = r('[data-action="notifications"]');
              return { h1Top: h1.top, accTop: acc.top, searchLeftOfBell: search.right <= bell.left + 1 };
            }''')
            print(name, box)
            assert box['searchLeftOfBell']
            assert abs(box['h1Top'] - box['accTop']) < 20
        page.goto('http://127.0.0.1:5185/resident/events.html')
        page.locator('[data-topbar="search"]').click()
        expect(page.locator('#home-topbar-search')).to_be_visible()
        page.screenshot(path='tmp/events-topbar-search.png')
        page.keyboard.press('Escape')
        page.screenshot(path='tmp/events-topbar.png')
        page.set_viewport_size({'width': 390, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        page.screenshot(path='tmp/events-topbar-mobile.png')
        assert not errors, errors
        print('Passed')
        browser.close()
finally:
    srv.kill()
