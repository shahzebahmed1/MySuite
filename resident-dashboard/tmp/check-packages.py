from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel='chrome')
    page = browser.new_page(viewport={"width": 1440, "height": 900}, timezone_id='America/Edmonton')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5174/resident/packages.html')
    expected = page.evaluate("getPackages().filter(pkg => String(pkg.suite) === String(getCurrentResident().suite)).length")
    expect(page.locator('.packages-record')).to_have_count(min(expected, 10))
    assert expected == 16
    expect(page.get_by_role('button', name='Previous page')).to_be_disabled()
    page.get_by_role('button', name='Next page').click()
    expect(page.locator('.packages-record')).to_have_count(6)
    expect(page.locator('.packages-reference > span:last-child').first).to_have_text('11')
    expect(page.get_by_role('button', name='Next page')).to_be_disabled()
    page.get_by_role('button', name='Previous page').click()
    expect(page.locator('.packages-record')).to_have_count(10)
    assert expected > 1
    assert page.get_by_role('tab').count() == 0
    assert page.locator('.packages-status.is-waiting').count() > 0
    assert page.locator('.packages-status.is-complete').count() > 0
    assert page.locator('.packages-status').filter(has_text='Picked up').count() > 0
    picked_up_count = page.evaluate("getPackages().filter(pkg => String(pkg.suite) === String(getCurrentResident().suite) && pkg.status === 'picked-up').length")
    assert page.locator('.packages-status').filter(has_text='Awaiting pickup').count() > 0
    assert page.locator('.packages-status').filter(has_text='Pending').count() == 0
    expect(page.get_by_text('Package room · Shelf A2', exact=True)).to_be_visible()
    ids_before = page.evaluate('getPackages().map(pkg => pkg.id)')
    page.reload()
    assert page.evaluate('getPackages().map(pkg => pkg.id)') == ids_before
    page.get_by_role('searchbox', name='Search packages').fill('Picked up')
    expect(page.locator('.packages-record')).to_have_count(picked_up_count)
    page.get_by_role('searchbox', name='Search packages').fill('')
    dates = page.locator('.packages-received time').evaluate_all('(items) => items.map(item => Date.parse(item.dateTime))')
    assert dates == sorted(dates, reverse=True)
    page.get_by_role('combobox', name='Filter packages by status').select_option('picked-up')
    expect(page.locator('.packages-record')).to_have_count(picked_up_count)
    assert all(text == 'Picked up' for text in page.locator('.packages-status').all_text_contents())
    refs = page.locator('.packages-reference > span:last-child').all_text_contents()
    page.get_by_role('combobox', name='Sort packages').select_option('oldest')
    assert page.locator('.packages-reference > span:last-child').all_text_contents() == list(reversed(refs))
    page.get_by_role('combobox', name='Filter packages by status').select_option('all')
    page.get_by_role('combobox', name='Sort packages').select_option('carrier')
    carriers = [text.split(' · ')[0] for text in page.locator('.packages-identity h3').all_text_contents()]
    assert carriers == sorted(carriers)
    page.get_by_role('combobox', name='Sort packages').select_option('newest')
    assert page.locator('.packages-carrier-logo img').evaluate_all('(items) => items.every(img => img.complete && img.naturalWidth > 0)')
    page.get_by_role('searchbox', name='Search packages').fill('no-match-xyz')
    expect(page.get_by_text('No matching packages', exact=True)).to_be_visible()
    page.get_by_role('searchbox', name='Search packages').fill('Amazon')
    assert page.locator('.packages-record').count() > 0
    assert all('Amazon' in text for text in page.locator('.packages-identity h3').all_text_contents())
    page.get_by_role('searchbox', name='Search packages').fill('')
    page.screenshot(path='tmp/packages-desktop.png', full_page=True)
    page.get_by_role('button', name='Switch to dark mode').click()
    page.wait_for_timeout(350)
    page.screenshot(path='tmp/packages-dark.png', full_page=True)
    for width in [390, 768, 1440]:
        page.set_viewport_size({"width": width, "height": 844})
        page.wait_for_timeout(350)
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), width
        if width == 390:
            page.screenshot(path='tmp/packages-mobile.png', full_page=True)
    page.evaluate("getCurrentResident = () => ({suite: '99999'}); window.dispatchEvent(new StorageEvent('storage', { key: PACKAGE_STORAGE_KEY }));")
    expect(page.get_by_text('No packages yet', exact=True)).to_be_visible()
    assert not errors, errors
    browser.close()
    print('Passed: all suite packages, mixed statuses, newest-first order, carrier images, search, empty states, dark mode, responsive layouts, and console errors.')
