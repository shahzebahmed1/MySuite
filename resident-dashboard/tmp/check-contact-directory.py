from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel='chrome')
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5174/resident/contact-directory.html')
    page.get_by_role('button', name='Sam Rivera Property manager').click()
    assert page.locator('#dir-contact-detail h2').inner_text() == 'Sam Rivera'
    assert page.locator('#dir-contact-detail a').first.get_attribute('href') == 'tel:4035551001'
    page.get_by_role('searchbox', name='Search contacts').fill('no-such-contact')
    assert page.locator('#dir-empty').is_visible()
    assert page.locator('#dir-contact-list button').count() == 0
    page.get_by_role('searchbox', name='Search contacts').fill('')
    page.get_by_role('tab', name='Approved contractors').click()
    assert page.locator('#dir-contact-list button').count() == 5
    page.get_by_role('button', name='Riverbend Electrical Electrical', exact=True).click()
    expect(page.locator('.dir-inline-documents .contractor-doc-row')).to_have_count(2)
    expect(page.get_by_role('button', name='View contractor details')).to_have_count(0)
    page.get_by_role('button', name='Document options for Liability_Insurance.pdf', exact=True).click()
    with page.expect_download() as download_info:
        page.get_by_role('menuitem', name='Download', exact=True).click()
    assert download_info.value.suggested_filename == 'Liability_Insurance.pdf'
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Document options for Electrical_Safety_Certificate.pdf', exact=True).click()
    with page.expect_popup() as popup_info:
        page.get_by_role('menuitem', name='View PDF', exact=True).click()
    popup_info.value.close()
    page.keyboard.press('Escape')
    page.screenshot(path='tmp/contact-directory-inline-documents.png', full_page=True)
    page.get_by_role('button', name='Summit Fire Protection Fire safety', exact=True).click()
    expect(page.locator('.dir-inline-documents')).to_have_text('No documents have been shared.')
    page.get_by_role('searchbox', name='Search contacts').fill('Plumbing')
    assert page.locator('#dir-contact-list button').count() == 1
    assert page.locator('#dir-contact-detail h2').inner_text() == 'Bow Valley Plumbing'
    page.get_by_role('searchbox', name='Search contacts').fill('')
    page.get_by_role('button', name='Switch to dark mode').click()
    assert page.locator('html').get_attribute('data-home-mode') == 'dark'
    page.screenshot(path='tmp/contact-directory-dark.png', full_page=True)
    for width in [390, 768, 1440]:
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), width
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(500)
    page.screenshot(path='tmp/contact-directory-mobile-dark.png', full_page=True)
    assert not errors, errors
    browser.close()
    print('Passed: selection, search, inline documents, download, preview, empty documents, dark mode, responsive widths, and console errors.')
