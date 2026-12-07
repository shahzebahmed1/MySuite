from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel='chrome', timeout=20000)
    page = browser.new_page(viewport={"width": 1440, "height": 1000}, timezone_id='America/Edmonton')
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5174/resident/amenities.html')
    page.get_by_role('button', name='Calendar', exact=True).click()
    expect(page.locator('.topbar-page-copy h1')).to_have_text('Building Bookings')
    expect(page.locator('#amenity-calendar-panel')).to_be_visible()
    expect(page.locator('#amenity-book-panel')).to_be_hidden()
    expect(page.locator('#amenity-list-panel')).to_be_hidden()
    assert page.locator('.amenity-agenda-booking').count() > 0
    panel_text = page.locator('#amenity-calendar-panel').inner_text()
    assert 'Suite 402' not in panel_text and 'Maria Santos' not in panel_text
    page.get_by_role('combobox', name='Filter calendar by space').select_option('pool')
    assert all(name == 'Pool' for name in page.locator('.amenity-agenda-booking strong').all_text_contents())
    page.locator('.amenity-calendar-day[aria-pressed="true"]').focus()
    selected = page.locator('.amenity-calendar-day[aria-pressed="true"]').get_attribute('data-booking-day')
    page.keyboard.press('ArrowRight')
    assert page.locator('.amenity-calendar-day[aria-pressed="true"]').get_attribute('data-booking-day') != selected
    previous_month = page.locator('#amenity-calendar-month').inner_text()
    page.get_by_role('button', name='Next month', exact=True).click()
    assert page.locator('#amenity-calendar-month').inner_text() != previous_month
    page.get_by_role('button', name='Today', exact=True).click()
    expect(page.locator('#amenity-calendar-month')).to_have_text(previous_month)
    page.get_by_role('combobox', name='Filter calendar by space').select_option('all')
    page.screenshot(path='tmp/amenity-calendar-desktop.png', full_page=True)
    for width in [390, 768, 1440]:
        page.set_viewport_size({"width": width, "height": 900})
        page.wait_for_timeout(250)
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), width
        if width == 390:
            page.screenshot(path='tmp/amenity-calendar-mobile.png', full_page=True)
    page.get_by_role('button', name='Switch to dark mode').click()
    page.screenshot(path='tmp/amenity-calendar-dark.png', full_page=True)
    page.get_by_role('button', name='Back to Amenity Bookings', exact=True).click()
    page.get_by_role('radio', name='Games room $20 per booking', exact=True).check()
    page.locator('[name="date"]').fill('2026-12-15')
    page.locator('[name="startTime"]').fill('13:00')
    page.locator('[name="endTime"]').fill('14:00')
    page.get_by_role('button', name='Confirm booking', exact=True).click()
    page.get_by_role('button', name='Calendar', exact=True).click()
    page.get_by_role('combobox', name='Filter calendar by space').select_option('games-room-test')
    page.get_by_role('button', name='Next month', exact=True).click()
    page.locator('[data-booking-day="2026-12-15"]').click()
    expect(page.locator('#amenity-day-bookings')).to_contain_text('Games room')
    expect(page.locator('#amenity-day-bookings')).to_contain_text('1:00 PM – 2:00 PM')
    page.get_by_role('button', name='Back to Amenity Bookings', exact=True).click()
    page.get_by_role('button', name='My bookings', exact=True).click()
    page.locator('[data-cancel-amenity]').click()
    page.get_by_role('button', name='Calendar', exact=True).click()
    assert page.locator('.amenity-agenda-booking').count() == 0
    assert not errors, errors
    print('Passed: building-wide calendar, space filter, keyboard dates, month navigation, today, privacy, responsive layout, dark mode, and live booking/cancellation updates.', flush=True)
    browser.close()
