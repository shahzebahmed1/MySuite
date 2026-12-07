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
        page.goto('http://127.0.0.1:5185/resident/service-requests.html')
        page.wait_for_timeout(400)

        expect(page.locator('#sr-exp-list input')).to_have_count(16)

        # Verify standard defaults (3, 5, 7, 13, 14, 16) are ON by default
        for std_id in (3, 5, 7, 13, 14, 16):
            assert page.locator('body').get_attribute(f'data-exp-{std_id}') == 'on'
        for opt_id in (1, 2, 4, 6, 8, 9, 10, 11, 12, 15):
            assert page.locator('body').get_attribute(f'data-exp-{opt_id}') == 'off'

        # Verify Option 1 and Option 2 design switcher
        expect(page.locator('body')).to_have_attribute('data-dashboard-design', 'option1')
        page.locator('label:has(input[name="sr-design"][value="option2"])').click()
        expect(page.locator('body')).to_have_attribute('data-dashboard-design', 'option2')
        page.locator('label:has(input[name="sr-design"][value="option1"])').click()
        expect(page.locator('body')).to_have_attribute('data-dashboard-design', 'option1')

        # Verify White / Grey background switcher
        expect(page.locator('body')).to_have_attribute('data-sr-bg', 'white')
        page.locator('label:has(input[name="sr-bg"][value="grey"])').click()
        expect(page.locator('body')).to_have_attribute('data-sr-bg', 'grey')
        page.locator('label:has(input[name="sr-bg"][value="white"])').click()
        expect(page.locator('body')).to_have_attribute('data-sr-bg', 'white')

        # Verify Text size switcher
        expect(page.locator('body')).to_have_attribute('data-sr-text', 'default')
        page.locator('label:has(input[name="sr-text"][value="large"])').click()
        expect(page.locator('body')).to_have_attribute('data-sr-text', 'large')
        page.locator('label:has(input[name="sr-text"][value="default"])').click()
        expect(page.locator('body')).to_have_attribute('data-sr-text', 'default')

        # Verify adjustable sidebar width slider
        expect(page.locator('#sr-width-val')).to_have_text('220px')
        page.locator('#sr-sidebar-width').fill('200')
        page.locator('#sr-sidebar-width').dispatch_event('input')
        expect(page.locator('#sr-width-val')).to_have_text('200px')
        page.locator('#sr-sidebar-width').fill('220')
        page.locator('#sr-sidebar-width').dispatch_event('input')
        expect(page.locator('#sr-width-val')).to_have_text('220px')

        # Verify Hide/Show design tools toggle
        expect(page.locator('#sr-tools-box')).to_be_visible()
        page.locator('#sr-tools-toggle').click()
        expect(page.locator('#sr-tools-box')).to_be_hidden()
        expect(page.locator('#sr-tools-toggle')).to_have_text('Show design tools')
        page.locator('#sr-tools-toggle').click()
        expect(page.locator('#sr-tools-box')).to_be_visible()
        expect(page.locator('#sr-tools-toggle')).to_have_text('Hide design tools')

        # Toggle each experiment on and off
        for i in range(1, 17):
            cb = page.locator(f'[data-exp-toggle="{i}"]')
            cb.check()
            assert page.locator('body').get_attribute(f'data-exp-{i}') == 'on'

        expect(page.locator('.sr-card-header > .service-toolbar')).to_be_visible()

        expect(page.locator('#maintenance-list')).to_have_css('border-top-width', '1px')
        expect(page.locator('#maintenance-list')).to_have_css('border-top-color', 'rgb(203, 213, 225)')
        expect(page.locator('#sidebar')).to_have_css('background-color', 'rgb(255, 255, 255)')

        expect(page.locator('.service-toolbar #service-new')).to_be_visible()

        expect(page.locator('.sr-card-header')).to_be_visible()
        expect(page.locator('.sr-card-header h2')).to_have_css('font-size', '20px')
        expect(page.locator('.sr-card-header p')).to_be_hidden()
        expect(page.locator('.sr-exp-breadcrumb')).to_have_count(0)
        expect(page.locator('.home-topbar-account > .sr-exp-topbar-search')).to_be_visible()
        expect(page.locator('.sr-exp-dropdown')).to_be_visible()
        expect(page.locator('.sr-exp-steps')).to_have_count(5)
        page.screenshot(path='tmp/sr-experiments-all-on.png', full_page=True)

        # Test Open option in #6 dropdown
        page.locator('.sr-exp-dropdown select').select_option('open')
        expect(page.locator('#maintenance-rows .service-request:visible')).to_have_count(3)

        # Reset all
        page.locator('[data-exp-bulk="off"]').click()
        expect(page.locator('.sr-card-header')).to_have_count(0)
        expect(page.locator('#maintenance-rows .service-request:visible')).to_have_count(5)

        assert not errors, errors
        print('Passed all 10 experiments!')
        browser.close()
finally:
    srv.kill()
