from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e:print(e))
 p.goto('http://127.0.0.1:4143',wait_until='networkidle')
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
  p.wait_for_timeout(450)

 for w,h in [(1366,768),(320,568),(390,844)]:
  size(w,h);print(w,report('.primary .guideLink'))
  p.screenshot(path='/workspace/entrada-'+str(w)+'.png',full_page=True)
 p.focus('.guideLink');p.keyboard.press('Enter');p.wait_for_timeout(250);p.keyboard.press('Escape');p.wait_for_timeout(120);print('focus',p.evaluate('document.activeElement.className'))
 login()
 for w,h in [(1366,768),(390,844)]:
  size(w,h)
  for tab in ['Combate','Box','Mapas','Alquimia','Templo','Mercado','Passe','Carteira','VIP']:
   goto(tab)
   if tab=='Combate':print(w,report('canvas .rates .supplies button.primary footer'))
   if w==390:print(tab,p.evaluate('document.body.scrollHeight'))
   if w in (390,1366):p.screenshot(path='/workspace/'+tab+'-'+str(w)+'.png',full_page=False)
   if p.evaluate('document.documentElement.scrollWidth>innerWidth'):print('overflow',w,tab,p.evaluate('document.documentElement.scrollWidth'))
 b.close()
