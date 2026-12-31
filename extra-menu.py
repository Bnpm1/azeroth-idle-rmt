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

 size(1366,768);login();goto('Box')
 p.get_by_text('Guia de Azeroth',exact=True).click()
 p.fill('dialog input','jaina')
 p.wait_for_timeout(500)
 p.screenshot(path='/workspace/Guia-1366.png')
 p.get_by_text('Ver no mapa',exact=False).click()
 assert p.locator('.atlasPage h3').inner_text()=='Jaina Proudmoore'
 print('guide to maps ok')
 p.click('header .icon')
 p.wait_for_selector('input[name=email]')
 p.goto('http://127.0.0.1:4144/admin')
 p.fill('[name=email]','admin@azeroth.local');p.fill('[name=password]','Admin123!')
 p.click('button.primary')
 p.wait_for_selector('.administration fieldset')
 p.wait_for_timeout(500)
 p.screenshot(path='/workspace/Administracao-1366.png')
 print('admin',p.locator('.administration h3').count())
 b.close()
