from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e:print(e))
 p.goto('http://127.0.0.1:4144',wait_until='networkidle')
 def size(w,h):
  p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(160)
 def login():
  p.fill('[name=email]','demo@azeroth.local');p.fill('[name=password]','Demo123!');p.click('button.primary');p.wait_for_selector('.stage canvas')
  if p.locator('dialog button.primary').count():p.click('dialog button.primary')
 def report(selectors):
  return p.evaluate("""sels=>sels.map(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.width,r.height,r.bottom].map(Math.round)})""",selectors.split())

 p.on('console',lambda m:print('console',m.text[:200]) if m.type in ('warning','error') else None)
 def goto(tab):
  if p.viewport_size['width']<=900:
   p.locator('.dock button').last.click()
   p.locator('.allRoutes button',has_text=tab).first.click()
  else:p.locator('nav button',has_text=tab).first.click()
  p.wait_for_timeout(220)

 def press(label):
  p.get_by_text(label,exact=True).first.click()
 def esc():
  p.keyboard.press('Escape');p.wait_for_timeout(100)
 size(390,844)
 login()
 p.click('button.audio');press('Ativar som');assert p.locator('input[type=range]').count()==3
 esc()
 goto('Alquimia')
 press('Orbes de captura');p.locator('.supplyItem:visible .primary').first.click()
 press('×100');print('checkout',p.locator('dialog').inner_text())
 press('Confirmar compra');p.wait_for_timeout(500)
 print('after',p.locator('.supplyItem:visible').first.inner_text())
 goto('Mercado');p.locator('main summary').first.click();press('Apenas astrais');press('Limpar filtros');press('Anunciar')
 p.locator('input[name=price]').first.fill('500')
 press('Anunciar lote');print('fees',p.locator('dialog').inner_text());esc()
 goto('Passe');press('Avançar ›');assert p.locator('.tier b').first.inner_text()=='Nv. 6'
 press('Nível atual');p.locator('button',has_text='Loja e conveniências').click()
 p.locator('button',has_text='espaço na Box').click();assert p.locator('dialog').count()==2;esc();esc()
 goto('Carteira');p.get_by_label('Filtrar extrato').select_option('gold')
 press('Recarga');p.wait_for_selector('dialog');esc()
 press('Saque');p.wait_for_selector('dialog');esc()
 goto('VIP');p.click('main button.primary');p.wait_for_selector('dialog');esc()
 goto('Mapas');press('Só acessíveis');print('zones',p.locator('.destinations button').count())
 goto('Box');p.locator('.boxGrid button').last.click();p.wait_for_timeout(400)
 print('profile',report('.profile'))
 goto('Combate');p.click('button.audio');press('Silenciar');esc()
 print('ok');b.close()
