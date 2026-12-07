import subprocess, time, os
from playwright.sync_api import sync_playwright

srv = subprocess.Popen(['node', 'server.mjs', '--no-open'], env=dict(os.environ, PORT='5185'), stdout=subprocess.DEVNULL)
time.sleep(2)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel='chrome', timeout=15000)
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        page.set_default_timeout(5000)
        for name in ['events', 'documents']:
            page.goto(f'http://127.0.0.1:5185/resident/{name}.html')
            page.wait_for_timeout(700)
            page.screenshot(path=f'tmp/{name}-topbar-mobile.png')
            print(name, page.evaluate('''() => ({
              overflow: document.documentElement.scrollWidth > window.innerWidth,
              h1: document.querySelector('.topbar-page-copy h1').getBoundingClientRect().toJSON(),
              acc: document.querySelector('.home-topbar-account').getBoundingClientRect().toJSON()
            })'''))
        browser.close()
finally:
    srv.kill()
