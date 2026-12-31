"""After npm run build. Requires Python Playwright and Chromium on PATH."""
import argparse
import os
import shutil
import socket
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright


def review(browser, url, output, baseline, width, height):
    mobile = width <= 900
    page = browser.new_page(viewport=dict(width=width, height=height),
                            device_scale_factor=2 if mobile else 1,
                            has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(6500)
    page.goto(url, wait_until='networkidle')
    page.evaluate('document.fonts.ready')

    def shot(name):
        page.wait_for_timeout(200)
        assert page.evaluate("""() => [document.documentElement, ...document.querySelectorAll('dialog[open]')]
            .every(e => e.scrollWidth <= e.clientWidth + 1)"""), (width, name)
        page.screenshot(path=output / f'{name}-{width}.png', scale='css')
        assert not errors, errors

    def route(tab):
        if mobile:
            page.locator('.dock button').last.tap()
            page.locator('.allRoutes button', has_text=tab).first.tap()
        else:
            page.locator('nav button', has_text=tab).first.click()

    def arena_visible(selector):
        assert page.locator(selector).evaluate('''canvas => {
            const r=canvas.getBoundingClientRect()
            return r.top>=0 && r.bottom<=innerHeight+1 &&
              [r.top+2,r.bottom-2].every(y=>document.elementFromPoint(r.left+r.width/2,y)===canvas)
        }'''), (width, selector)

    shot('entrada')
    assert page.locator('.gateway input').evaluate_all('items=>items.every(e=>e.offsetHeight>=44)')
    page.click('.guideLink')
    page.get_by_text('Arte individual').click()
    assert page.locator('.guideList button').count() == 44
    for value, label in [('5','Ver vitória'), ('4','Ver derrota'), ('0','Ver ataque')]:
        page.select_option('.guideSequence',value)
        page.get_by_text(label, exact=True).click()
        page.locator('.playback button').last.click()
        assert page.locator('.playback button').last.get_attribute('data-slow') == 'true'
    page.emulate_media(reduced_motion='reduce')
    page.get_by_text('Quadros', exact=True).click()
    frame = page.locator('.filmstrip input')
    assert frame.input_value() == '12'
    page.click('[aria-label="Quadro seguinte"]')
    assert frame.input_value() == '13'
    page.click('[aria-label="Quadro anterior"]')
    page.locator('.rehearsal canvas').scroll_into_view_if_needed()
    page.wait_for_timeout(650)
    shot('guia')
    name = f'impacto-{width}.png'
    pixels = page.locator('.rehearsal canvas').screenshot(path=output / name, animations='disabled')
    if baseline:
        assert pixels == (baseline / name).read_bytes(), name
    frame.press('End')
    assert frame.input_value() == '23'
    shot('derrota')
    frame.press('ArrowLeft')
    assert frame.input_value() == '22'
    shot('queda')
    frame.press('ArrowLeft')
    assert frame.input_value() == '21'
    shot('vitoria')
    frame.press('ArrowLeft')
    assert frame.input_value() == '20'
    shot('elevacao')
    frame.press('End')
    assert frame.input_value() == '23'
    page.click('[aria-label="Quadro seguinte"]')
    assert frame.input_value() == '0'
    page.keyboard.press('Escape')
    page.emulate_media(reduced_motion='no-preference')
    page.fill('[name=email]', 'demo@azeroth.local')
    page.fill('[name=password]', 'Demo123!')
    page.click('button.primary')
    page.wait_for_selector('.stage canvas')
    if page.locator('dialog button.primary').count():
        page.click('dialog button.primary')
    for tab in ['Combate','Box','Mapas','Alquimia','Templo','Mercado','Passe','Carteira','VIP']:
        route(tab)
        shot(tab)
        if tab == 'Combate':
            assert page.locator('.hunt .rates > div').evaluate_all('items => items.length === 6 && items.every(e => e.scrollWidth <= e.clientWidth + 1)'), width
            arena_visible('.hunt canvas')
            page.click('.expandBattle')
            shot('arena')
            arena_visible('.theater canvas')
            page.click('.theater .audio')
            page.keyboard.press('Escape')
            assert page.locator('dialog[open]').count() == 1
            page.keyboard.press('Escape')
            assert page.locator('.expandBattle:focus').count() == 1
            page.get_by_text('Diário de capturas', exact=True).click()
            page.wait_for_selector('.chronicle .records[aria-busy=false]')
            page.get_by_text('Destaques', exact=True).click()
            page.wait_for_selector('.chronicle .records[aria-busy=false]')
            assert 'Falha' not in page.locator('.chronicle').inner_text()
            shot('diario')
            page.keyboard.press('Escape')
        elif tab == 'Box':
            page.get_by_text('Lista detalhada', exact=True).click()
            shot('lista')
            page.fill('.boxSearch input','zzzzzz')
            shot('sem-resultados')
            assert not page.locator('.boxGrid button').count()
        elif tab == 'Alquimia':
            page.locator('.supplyItem .primary').first.click()
            shot('estoque')
            page.keyboard.press('Escape')
        elif tab == 'Templo':
            page.click('.offeringGuide button:last-child')
            page.wait_for_selector('.scoreFilter')
            shot('busca-templo')
            page.click('.scoreFilter')
            page.wait_for_selector('.scoreFilter', state='detached')
            route('Templo')
        elif tab == 'Mercado':
            first = page.locator('.auctionRow').first
            first.wait_for()
            top = first.bounding_box()['y']
            print('Primeira oferta', width, top, flush=True)
            if height >= width or width >= 640:
                assert top <= height * .35, (width, top)
            page.locator('.auctionRow').nth(1).click()
            page.locator('.lotBody select').select_option(index=1)
            shot('comparar')
            page.click('.bidActions button.primary')
            page.wait_for_selector('dialog[aria-label="Confirmar negociação"]')
            page.keyboard.press('Escape')
            if width < 1100:
                page.keyboard.press('Escape')
            page.click('.filterGate')
            shot('filtros')
            shortcut = page.locator('.tradeShortcuts button').first
            shortcut.click()
            assert shortcut.get_attribute('aria-pressed') == 'true'
            shortcut.click()
            page.click('.marketFilters .primary')
            page.locator('.currencyTabs button').last.click()
            shot('RMT')
            page.locator('.auctionRow', has_text='Arthas').first.click()
            page.fill('.bidActions input','12,505')
            assert not page.locator('.bidActions input').evaluate('input=>input.checkValidity()')
            page.fill('.bidActions input','12,50')
            page.click('.bidActions form button')
            page.wait_for_selector('.receipt')
            assert '12,50' in page.locator('.receipt').inner_text()
            shot('lance')
            page.keyboard.press('Escape')
            page.click('.bidActions button.primary')
            page.wait_for_selector('.receipt')
            shot('compra')
            page.keyboard.press('Escape')
            if width < 1100:
                page.keyboard.press('Escape')
            page.get_by_text('Anunciar', exact=True).first.click()
            shot('anuncio')
            page.select_option('select[name=currency]', 'credits')
            page.fill('input[name=price]','15,79')
            page.fill('input[name=buyout]','20,02')
            page.get_by_text('Publicar anúncio', exact=True).click()
            confirmation = page.locator('dialog[aria-label="Confirmar negociação"]')
            text = confirmation.inner_text()
            assert '15,79' in text and '20,02' in text
            shot('taxa')
            page.keyboard.press('Escape')
    page.close()
    print(f'OK {width} × {height}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=Path('visual-review'))
    parser.add_argument('--baseline', type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if args.baseline and args.baseline.resolve() == args.output.resolve():
        parser.error('Use duas pastas diferentes para comparar.')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    env = dict(PATH=os.environ['PATH'], HOST='127.0.0.1', PORT=str(port), DEMO='1', DB_PATH=':memory:')
    server = subprocess.Popen(['node', '--import', 'tsx', 'server/index.ts'], env=env)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError('Servidor de demonstração indisponível')
                with socket.socket() as probe:
                    if probe.connect_ex(('127.0.0.1', port)) == 0:
                        break
                time.sleep(.1)
            for size in [(320,568),(390,844),(667,375),(844,390),(1366,768)]:
                review(browser, f'http://127.0.0.1:{port}', args.output, args.baseline, *size)
            browser.close()
    finally:
        server.terminate()
        server.wait()
