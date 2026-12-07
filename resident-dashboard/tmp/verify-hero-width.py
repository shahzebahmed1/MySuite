import http.server
import threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/resident/index.html', wait_until='networkidle')
    page.locator('label', has_text='Option 7').click()
    page.wait_for_timeout(200)

    # Split (3/4 Width)
    split_boxes = page.evaluate('''() => ({
      heroW: Math.round(document.querySelector('.hero-suite-bar').getBoundingClientRect().width),
      gridW: Math.round(document.querySelector('.hero-two-by-two').getBoundingClientRect().width),
    })''')
    assert split_boxes['heroW'] < split_boxes['gridW'], split_boxes
    weather_text = page.locator('.hero-inline-weather').inner_text()
    assert '-2°C' in weather_text and 'Calgary, AB' in weather_text, weather_text
    page.locator('input[name="hero-bg"][value="9"]').locator('..').click()
    page.locator('label', has_text='White').click()
    page.locator('#home-hero-gradient').fill('50')
    page.locator('#home-hero-gradient').dispatch_event('input')
    page.wait_for_timeout(200)
    page.screenshot(path='tmp/dashboard-hero-34-weather.png')

    # Weather toggle Off / On
    page.locator('input[name="hero-weather"][value="off"]').locator('..').click()
    assert not page.locator('.hero-inline-weather').is_visible()
    page.locator('input[name="hero-weather"][value="on"]').locator('..').click()
    assert page.locator('.hero-inline-weather').is_visible()
    assert page.locator('.hero-santa-hat').count() == 0

    # 1/2 Width
    page.locator('input[name="hero-width"][value="half"]').locator('..').click()
    page.wait_for_timeout(200)
    half_boxes = page.evaluate('''() => ({
      heroW: Math.round(document.querySelector('.hero-suite-bar').getBoundingClientRect().width),
      payW: Math.round(document.querySelector('.hero-payment-card').getBoundingClientRect().width),
    })''')
    assert abs(half_boxes['heroW'] - half_boxes['payW']) <= 1, half_boxes
    page.screenshot(path='tmp/dashboard-hero-half.png')

    # Full Width
    page.locator('input[name="hero-width"][value="full"]').locator('..').click()
    page.wait_for_timeout(200)
    full_boxes = page.evaluate('''() => {
      const hero = document.querySelector('.hero-suite-bar').getBoundingClientRect();
      const inlinePay = document.querySelector('.hero-inline-payment').getBoundingClientRect();
      const grid = document.querySelector('.hero-two-by-two').getBoundingClientRect();
      return {
        heroW: Math.round(hero.width),
        gridW: Math.round(grid.width),
        inlinePayLeft: Math.round(inlinePay.left),
        heroMid: Math.round(hero.left + hero.width / 2),
        payCount: document.querySelectorAll('.hero-payment-card').length,
      };
    }''')
    print('Split:', split_boxes, 'Full:', full_boxes)
    assert abs(full_boxes['heroW'] - full_boxes['gridW']) <= 1, full_boxes
    assert full_boxes['inlinePayLeft'] > full_boxes['heroMid'], full_boxes
    assert full_boxes['payCount'] == 0, full_boxes
    div = page.locator('[data-hero-divider]')
    div.click()
    assert 'is-hidden' in (div.get_attribute('class') or ''), 'divider did not hide'
    div.click()
    assert 'is-hidden' not in (div.get_attribute('class') or ''), 'divider did not restore'
    page.locator('input[name="hero-bg"][value="5"]').locator('..').click()
    page.locator('label', has_text='White').click()
    page.locator('#home-hero-gradient').fill('75')
    page.locator('#home-hero-gradient').dispatch_event('input')
    page.locator('#home-hero-height').fill('280')
    page.locator('#home-hero-height').dispatch_event('input')
    page.locator('#home-hero-x').fill('70')
    page.locator('#home-hero-x').dispatch_event('input')
    page.locator('#home-hero-y').fill('30')
    page.locator('#home-hero-y').dispatch_event('input')
    page.locator('#home-hero-zoom').fill('135')
    page.locator('#home-hero-zoom').dispatch_event('input')
    page.wait_for_timeout(300)
    styles = page.evaluate('''() => {
      const cs = getComputedStyle(document.querySelector('.hero-suite-bar'));
      return {
        bg: cs.backgroundImage,
        h: Math.round(document.querySelector('.hero-suite-bar').getBoundingClientRect().height),
        pos: cs.backgroundPosition,
        size: cs.backgroundSize,
      };
    }''')
    grad_val = page.locator('#home-grad-val').inner_text()
    grad_start = page.evaluate('''() => document.body.style.getPropertyValue('--hero-grad-start')''')
    print('Bg5:', styles, 'Grad:', grad_val, grad_start)
    assert 'hero-welcome-5.jpg' in styles['bg'], styles
    assert styles['h'] == 280, styles
    assert styles['pos'] == '70% 30%', styles
    assert '135%' in styles['size'], styles
    assert grad_val == '75%' and float(grad_start) > 0.7, (grad_val, grad_start)
    page.locator('input[name="hero-bg"][value="6"]').locator('..').click()
    page.wait_for_timeout(150)
    bg6 = page.evaluate('''() => getComputedStyle(document.querySelector('.hero-suite-bar')).backgroundImage''')
    assert 'hero-welcome-6.jpg' in bg6, bg6
    page.locator('input[name="hero-bg"][value="7"]').locator('..').click()
    page.wait_for_timeout(150)
    bg7 = page.evaluate('''() => getComputedStyle(document.querySelector('.hero-suite-bar')).backgroundImage''')
    assert 'hero-welcome-7.jpg' in bg7, bg7
    page.locator('input[name="hero-bg"][value="8"]').locator('..').click()
    page.wait_for_timeout(150)
    bg8 = page.evaluate('''() => getComputedStyle(document.querySelector('.hero-suite-bar')).backgroundImage''')
    assert 'hero-welcome-8.jpg' in bg8, bg8
    page.locator('input[name="hero-bg"][value="9"]').locator('..').click()
    page.wait_for_timeout(150)
    bg9 = page.evaluate('''() => getComputedStyle(document.querySelector('.hero-suite-bar')).backgroundImage''')
    assert 'hero-welcome-9.jpg' in bg9, bg9
    page.screenshot(path='tmp/dashboard-hero-9.png')
    page.locator('#home-hero-upload').set_input_files('assets/hero-welcome-5.jpg')
    page.wait_for_timeout(200)
    bg_custom = page.evaluate('''() => getComputedStyle(document.querySelector('.hero-suite-bar')).backgroundImage''')
    assert bg_custom.startswith('url("data:image/'), bg_custom[:60]
    assert page.locator('#home-sidebar-tools').is_visible()
    assert page.locator('.hero-stat-icon').first.is_visible()
    assert page.locator('.hero-stat-divider').first.is_visible()
    page.locator('input[name="stats-style"][value="classic"]').locator('..').click()
    assert not page.locator('.hero-stat-icon').first.is_visible()
    assert not page.locator('.hero-stat-divider').first.is_visible()
    page.locator('input[name="stats-style"][value="icons"]').locator('..').click()
    assert page.locator('.hero-stat-icon').first.is_visible()
    page.locator('#home-tools-toggle').click()
    page.wait_for_timeout(150)
    assert not page.locator('#home-sidebar-tools').is_visible()
    assert 'Show tools' in page.locator('#home-tools-toggle').inner_text()
    page.screenshot(path='tmp/dashboard-tools-hidden.png')
    page.locator('#home-tools-toggle').click()
    page.wait_for_timeout(150)
    assert page.locator('#home-sidebar-tools').is_visible()
    assert not errors, errors
    page.screenshot(path='tmp/dashboard-hero-7.png')
    browser.close()
httpd.shutdown()
print('Verified Header banner width toggle!')
