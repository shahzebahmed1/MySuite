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
        page.goto('http://127.0.0.1:5185/resident/')
        page.wait_for_timeout(400)
        expect(page.locator('.home-brief')).to_be_visible()

        for mode in ['option2', 'option3', 'option4', 'option5']:
            page.locator(f'.design-switcher label:has(input[value="{mode}"])').click()
            page.wait_for_timeout(250)
            expect(page.locator('#alt-dashboard')).to_be_visible()
            expect(page.locator('.home-brief')).to_be_hidden()
            if mode == 'option2':
                print('OPT2 ALIGN:', page.evaluate('() => { const r = s => { const x = document.querySelector(s).getBoundingClientRect(); return Math.round(x.top + x.height / 2); }; return { brandMid: r(".sidebar .brand"), searchMid: r(".topbar-search-field"), accMid: r(".home-topbar-account") }; }'))
            page.screenshot(path=f'tmp/design-{mode}.png')

        page.locator('.design-switcher label:has(input[value="option1"])').click()
        expect(page.locator('.home-brief')).to_be_visible()

        page.locator('.design-switcher label:has(input[value="option3"])').click()
        page.set_viewport_size({'width': 390, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')

        assert not errors, errors
        print('Passed all 4 options!')
        browser.close()
finally:
    srv.kill()
