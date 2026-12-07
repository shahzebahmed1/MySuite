from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel='chrome')
    page = browser.new_page(viewport={"width": 1440, "height": 1000}, timezone_id='America/Edmonton')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5174/resident/maintenance.html')
    expect(page).to_have_url('http://127.0.0.1:5174/resident/service-requests.html')
    expect(page.locator('.sidebar a[aria-current="page"]')).to_have_text('Service Requests')
    heading = page.locator('.topbar-page-copy h1').bounding_box()
    button = page.get_by_role('button', name='New request', exact=True).bounding_box()
    assert button['x'] > heading['x'] and abs((button['y'] + button['height'] / 2) - (heading['y'] + heading['height'] / 2)) < 3
    assert button['y'] < page.locator('#maintenance-list').bounding_box()['y']
    expected = page.evaluate("getMaintenance().filter(item => String(item.suite) === String(getCurrentResident().suite)).length")
    expect(page.locator('.service-request')).to_have_count(expected)
    assert expected >= 5
    page.locator('.service-request summary').first.click()
    expect(page.locator('.service-request[open] .service-request-details')).to_be_visible()
    page.locator('.service-request summary').first.click()
    page.get_by_role('combobox', name='Filter service requests by status').select_option('in-progress')
    expect(page.locator('.service-request')).to_have_count(1)
    expect(page.locator('.service-status')).to_have_text('In progress')
    page.get_by_role('combobox', name='Filter service requests by status').select_option('all')
    page.get_by_role('searchbox', name='Search service requests').fill('no-match-request')
    expect(page.get_by_text('No matching requests', exact=True)).to_be_visible()
    page.get_by_role('searchbox', name='Search service requests').fill('')
    page.screenshot(path='tmp/service-requests-desktop.png', full_page=True)
    page.get_by_role('button', name='New request', exact=True).click()
    expect(page.locator('#service-new')).to_be_hidden()
    expect(page.get_by_role('combobox', name='Request Type', exact=True)).to_be_focused()
    page.screenshot(path='tmp/service-requests-form.png', full_page=True)
    page.get_by_role('textbox', name='Subject', exact=True).fill('Kitchen drawer is stuck')
    page.get_by_label('Request Type', exact=True).select_option('Other')
    page.get_by_label('Priority', exact=True).select_option('high')
    page.get_by_label('Location', exact=True).select_option('Kitchen')
    page.get_by_role('textbox', name='Detailed Description', exact=True).fill('The drawer below the counter is stuck and will not open.')
    expect(page.get_by_role('checkbox')).not_to_be_checked()
    page.locator('#service-files').set_input_files({'name': 'unsupported.exe', 'mimeType': 'application/octet-stream', 'buffer': b'unsupported'})
    expect(page.locator('#service-file-status')).to_contain_text('not a supported file type')
    expect(page.locator('#service-pending-files li')).to_have_count(0)
    page.get_by_role('checkbox').check()
    page.locator('#service-files').set_input_files([{'name': 'drawer-photo.png', 'mimeType': 'image/png', 'buffer': b'demo image attachment'}, {'name': 'notes.txt', 'mimeType': 'text/plain', 'buffer': b'The drawer is stuck.'}])
    expect(page.locator('#service-pending-files li')).to_have_count(2)
    page.get_by_role('button', name='Remove drawer-photo.png', exact=True).click()
    expect(page.locator('#service-pending-files li')).to_have_count(1)
    page.get_by_role('button', name='Send', exact=True).click()
    expect(page.locator('.service-title strong').first).to_have_text('Kitchen drawer is stuck')
    expect(page.locator('.service-status').first).to_have_text('Submitted')
    page.reload()
    expect(page.locator('.service-title strong').first).to_have_text('Kitchen drawer is stuck')
    saved = page.evaluate("getMaintenance().find(item => item.title === 'Kitchen drawer is stuck')")
    assert saved['category'] == 'Other' and saved['location'] == 'Kitchen'
    assert saved['priority'] == 'high' and saved['permissionToEnter'] is True
    assert len(saved['attachments']) == 1 and saved['attachments'][0]['name'] == 'notes.txt'
    page.locator('.service-request summary').first.click()
    expect(page.locator('.service-request[open]')).to_contain_text('Granted')
    with page.expect_download() as download_info:
        page.get_by_role('button', name='notes.txt Download', exact=True).click()
    download = download_info.value
    assert download.suggested_filename == 'notes.txt'
    with open(download.path(), 'rb') as attachment:
        assert attachment.read() == b'The drawer is stuck.'
    page.locator('.service-request summary').first.click()
    for width in [390, 768, 1440]:
        page.set_viewport_size({"width": width, "height": 900})
        page.wait_for_timeout(350)
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), width
        if width == 390:
            page.screenshot(path='tmp/service-requests-mobile.png', full_page=True)
            page.get_by_role('button', name='New request', exact=True).click()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            page.screenshot(path='tmp/service-requests-form-mobile.png', full_page=True)
            page.get_by_role('button', name='Cancel', exact=True).click()
    page.get_by_role('button', name='Switch to dark mode').click()
    page.wait_for_timeout(350)
    page.screenshot(path='tmp/service-requests-dark.png', full_page=True)
    page.get_by_role('button', name='New request', exact=True).click()
    page.screenshot(path='tmp/service-requests-form-dark.png', full_page=True)
    page.goto('http://127.0.0.1:5174/resident/')
    expect(page.locator('#maint-list')).to_contain_text('Kitchen drawer is stuck')
    expect(page.locator('#home-maint-view-all')).to_have_attribute('href', 'service-requests.html')
    assert not errors, errors
    browser.close()
    print('Passed: legacy redirect, navigation rename, request list, details, search, statuses, form submission, persistence, dashboard integration, mobile and dark mode, and console errors.')
