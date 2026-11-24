from playwright.sync_api import sync_playwright
import json

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5174/resident/')
    page.screenshot(path='tmp/pdfs/dashboard-current.png', full_page=True)
    print(json.dumps(page.locator('.home-brief-panel').evaluate('''el => ({width:el.clientWidth, scroll:el.scrollWidth, columns:getComputedStyle(el).gridTemplateColumns, areas:getComputedStyle(el).gridTemplateAreas, cards:[...el.children].map(c=>({id:c.id,width:c.clientWidth,area:getComputedStyle(c).gridArea,display:getComputedStyle(c).display}))})'''), indent=2))
    for width in [1440, 1280, 1100, 1024, 1000, 900, 801, 800, 600, 390, 320]:
        page.set_viewport_size({'width': width, 'height': 1000})
        page.screenshot(path=f'tmp/pdfs/dashboard-{width}.png', full_page=True)
        print(json.dumps(page.evaluate('''() => ({viewport:innerWidth, pageWidth:document.documentElement.scrollWidth, cards:[...document.querySelectorAll('.home-community article,.home-reference article')].filter(c=>getComputedStyle(c).display!=='none').map(c=>({id:c.id,width:c.clientWidth,overflow:c.scrollWidth>c.clientWidth+1}))})''')))
    page.set_viewport_size({'width': 1440, 'height': 1000})
    def booking_order():
        return page.locator('.home-bookings-column').evaluate("el => [...el.children].slice(0,3).map(node => node.id || 'heading')")
    page.get_by_label('Card first', exact=True).check()
    assert booking_order() == ['booking-promo', 'heading', 'schedule']
    page.reload()
    assert page.get_by_label('Card first', exact=True).is_checked()
    assert booking_order() == ['booking-promo', 'heading', 'schedule']
    page.screenshot(path='tmp/pdfs/dashboard-card-first.png', full_page=True)
    page.get_by_label('Bookings first', exact=True).check()
    assert booking_order() == ['heading', 'schedule', 'booking-promo']
    page.reload()
    assert page.get_by_label('Bookings first', exact=True).is_checked()
    assert booking_order() == ['heading', 'schedule', 'booking-promo']
    page.get_by_label('Title first', exact=True).check()
    assert booking_order() == ['heading', 'booking-promo', 'schedule']
    page.reload()
    assert page.get_by_label('Title first', exact=True).is_checked()
    assert booking_order() == ['heading', 'booking-promo', 'schedule']
    assert page.locator('#schedule-list .schedule-row').count() == 2
    page.screenshot(path='tmp/pdfs/dashboard-title-first.png', full_page=True)
    page.get_by_role('link', name='View Calendar').click()
    assert page.locator('#modal').evaluate('(el)=>el.open')
    assert page.locator('#modal-title').inner_text() == 'Community Calendar'
    page.locator('[data-action="close-modal"]').click()
    assert page.locator('#suite-record').get_by_text('Condo Fee', exact=True).count() == 1
    assert page.locator('#suite-record').get_by_text('Due in 7 Days', exact=True).count() == 1
    page.get_by_role('button', name='Make Payment', exact=True).click()
    assert page.locator('#modal').evaluate('(el)=>el.open')
    page.locator('[data-action="close-modal"]').click()
    page.get_by_role('button', name='Switch to dark mode', exact=True).click()
    assert page.locator('html').get_attribute('data-home-mode') == 'dark'
    page.screenshot(path='tmp/pdfs/dashboard-dark.png', full_page=True)
    assert not errors, errors
    print('PASS: payment dialog, dark mode, and no JavaScript errors.')
    browser.close()
