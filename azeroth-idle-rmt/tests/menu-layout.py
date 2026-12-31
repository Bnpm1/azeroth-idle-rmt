"""Verificação opcional com Playwright Python e Chromium contra a demonstração local."""
import os
import shutil
from playwright.sync_api import sync_playwright

PAGES = ['Combate', 'Box', 'Mapas', 'Alquimia', 'Templo', 'Mercado', 'Passe', 'Carteira', 'VIP']
SIZES = [(1366, 768), (390, 844), (320, 568), (901, 768), (960, 800), (1023, 768), (1024, 768), (375, 812), (844, 390), (768, 1024), (1920, 1080)]


def check(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.goto(f"http://127.0.0.1:{int(os.getenv('PORT','3000'))}", wait_until='networkidle')
    page.set_viewport_size({'width': 320, 'height': 568})
    assert page.locator('button.primary').bounding_box()['y'] < 520
    page.set_viewport_size({'width': 1366, 'height': 768})
    page.wait_for_selector('.showpiece img:visible')
    assert page.locator('.trio img').evaluate_all(
        'imgs=>imgs.length===3 && imgs.every(i=>i.clientWidth===i.clientHeight && i.clientHeight>=96)')
    initial = page.locator('.cycle h2').inner_text()
    page.get_by_label('Próxima região').click()
    assert page.locator('.cycle h2').inner_text() != initial
    page.get_by_label('Região anterior').click()
    assert page.locator('.cycle h2').inner_text() == initial
    page.set_viewport_size({'width': 320, 'height': 568})
    page.focus('.guideLink')
    page.keyboard.press('Enter')
    page.wait_for_selector('dialog[open]')
    page.set_viewport_size({'width': 1366, 'height': 768})
    page.wait_for_selector('.rehearsal canvas[width="480"]')
    page.click('.replay')
    page.get_by_label('Ver ataque em câmera lenta').click()
    page.emulate_media(reduced_motion='reduce')
    assert not page.locator('.playback').is_visible()
    page.emulate_media(reduced_motion='no-preference')
    page.get_by_label('Buscar no guia').fill('Jaina')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.emulate_media(reduced_motion='reduce')
    canvas = page.locator('.rehearsal canvas')
    previous = page.get_by_role('button', name='Arte anterior')
    with page.expect_request_finished(lambda r: r.url.endswith('/77-astral-motion.webp')):
        previous.click()
        page.get_by_role('button', name='✦ Astral').click()
    assert previous.get_attribute('aria-pressed') == 'true'
    page.wait_for_timeout(350)
    old_frame = canvas.evaluate('c=>c.toDataURL()')
    with page.expect_request_finished(lambda r: r.url.endswith('/77-astral-cel.webp')):
        previous.click()
    page.wait_for_timeout(350)
    assert old_frame != canvas.evaluate('c=>c.toDataURL()')
    page.emulate_media(reduced_motion='no-preference')
    assert page.locator('dialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
    page.set_viewport_size({'width': 320, 'height': 568})
    page.keyboard.press('Escape')
    page.wait_for_selector('.guideLink:focus')
    page.fill('[name=email]', 'demo@azeroth.local')
    page.fill('[name=password]', 'Demo123!')
    page.click('button.primary')
    page.wait_for_selector('.stage canvas')
    if page.locator('dialog button.primary').count():
        page.click('dialog button.primary')
    for width, height in SIZES:
        page.set_viewport_size({'width': width, 'height': height})
        for name in PAGES:
            if width <= 900:
                page.locator('.dock button').last.click()
                page.locator('.allRoutes button', has_text=name).click()
            else:
                page.locator('nav button', has_text=name).click()
            page.wait_for_selector(f'[data-page="{name}"]')
            if name in ['Mercado','Passe','Carteira','VIP']:
                page.wait_for_selector('.economy .vault')
            page.evaluate('()=>document.fonts.ready')
            page.wait_for_timeout(150)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (name, width)
            if name == 'Mercado' and width in [320,390,1366]:
                if width == 390:
                    assert page.evaluate('document.body.scrollHeight < 1000')
                for offer in page.locator('.auctionRow').all():
                    offer.click()
                    assert page.locator('.lotBody').count() == 1
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width, offer.inner_text())
                    offer.click()
                page.get_by_label('Ordenar ofertas').select_option('price')
                page.get_by_text('Anunciar',exact=True).click()
                page.get_by_text('Lote de ouro',exact=True).click()
                assert page.locator('select[name=lot]').is_visible()
            if width <= 900:
                assert page.locator('.dock button[aria-current=page]').inner_text() == name
            if name == 'Box' and width in [320, 390]:
                page.locator('.boxGrid button').first.click()
                page.wait_for_selector('dialog .profile')
                assert page.locator('dialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
                page.keyboard.press('Escape')
                page.wait_for_selector('.boxGrid button:focus')
            if name == 'Alquimia':
                if width == 390:
                    assert page.evaluate('document.body.scrollHeight < 1100')
                    page.locator('.autoRules summary').click()
                    assert page.locator('.controls select').is_visible()
                    page.locator('.autoRules summary').click()
                assert page.locator('.supplyItem .relic:visible').count() == 6
            if name == 'Combate':
                if width == 1366:
                    assert page.locator('.stage canvas').bounding_box()['width'] >= 640
                footer = page.locator('footer').bounding_box()['y']
                for selector in ['.rates', '.supplies button'] if height >= 768 else ['.rates']:
                    rect = page.locator(selector).bounding_box()
                    assert rect['y'] + rect['height'] <= footer, (width, selector, rect, footer)
            if name == 'Passe':
                assert page.locator('.tier').count() <= 5
        print(width, height, 'OK')
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:
            check(browser.new_page())
        finally:
            browser.close()
