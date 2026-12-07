from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel='chrome')
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto('http://127.0.0.1:5181/resident/documents.html')

    expect(page.locator('.drive-folder')).to_have_count(5)
    expect(page.locator('.drive-file')).to_have_count(8)
    page.screenshot(path='tmp/documents-grid.png', full_page=True)

    page.locator('.drive-folder[data-folder=minutes]').click()
    expect(page.locator('.drive-file')).to_have_count(2)
    expect(page.locator('.drive-crumb.current')).to_have_text('Meeting Minutes')
    page.get_by_role('button', name='Documents', exact=True).click()
    expect(page.locator('.drive-folder')).to_have_count(5)

    page.get_by_role('button', name='Switch to list layout').click()
    expect(page.locator('.drive-row')).to_have_count(8)
    page.screenshot(path='tmp/documents-list.png', full_page=True)

    page.get_by_role('searchbox', name='Search documents').fill('zzzz')
    expect(page.get_by_text('No results found')).to_be_visible()
    page.get_by_role('button', name='Clear search').first.click()
    page.get_by_role('searchbox', name='Search documents').fill('budget')
    expect(page.locator('.drive-row')).to_have_count(1)
    page.get_by_role('searchbox', name='Search documents').fill('')

    page.locator('.drive-row').first.dblclick()
    expect(page.locator('#drive-preview')).to_be_visible()
    page.screenshot(path='tmp/documents-preview.png')
    with page.expect_download() as d:
        page.get_by_role('button', name='Download').click()
    assert d.value.suggested_filename.endswith('.pdf')
    page.keyboard.press('Escape')

    page.locator('.drive-row .drive-more').first.click()
    expect(page.get_by_role('menuitem', name='Preview')).to_be_visible()
    page.screenshot(path='tmp/documents-menu.png')
    page.keyboard.press('Escape')

    page.get_by_role('button', name='Switch to dark mode').click()
    page.get_by_role('button', name='Switch to grid layout').click()
    page.screenshot(path='tmp/documents-dark.png', full_page=True)

    for width in [390, 768, 1440]:
        page.set_viewport_size({'width': width, 'height': 900})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), width
    page.set_viewport_size({'width': 390, 'height': 844})
    page.screenshot(path='tmp/documents-mobile.png', full_page=True)
    assert not errors, errors
    browser.close()
    print('Passed')

