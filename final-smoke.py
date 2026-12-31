from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1366,'height':960})
 p.set_default_timeout(18000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda msg:errors.append(msg.text) if msg.type in ('warning','error') else None)
 p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 p.goto('http://127.0.0.1:4128',wait_until='networkidle')
 p.screenshot(path='/workspace/final-gateway.png')
 p.fill('[name=email]','demo@azeroth.local')
 p.fill('[name=password]','Demo123!')
 p.click('button.primary')
 p.wait_for_selector('.stage canvas')
 p.wait_for_timeout(500)
 if p.locator('dialog button.primary').count():p.click('dialog button.primary')
 p.wait_for_timeout(1700)
 p.screenshot(path='/workspace/final-combat.png')
 for width in [1366,1024,768,390,320]:
  p.set_viewport_size({'width':width,'height':850})
  for tab in ['Combate','Box','Mapas','Templo','Alquimia','Mercado','Passe','Carteira','VIP']:
   p.locator('nav button',has_text=tab).first.click()
   p.wait_for_timeout(100)
   if tab=='Combate':
    print(width,p.locator('canvas').evaluate('(c)=>[c.width,c.height,c.clientWidth,c.getContext("2d").imageSmoothingEnabled]'))
   if p.evaluate('document.documentElement.scrollWidth>innerWidth'):print('overflow',width,tab,p.evaluate('document.documentElement.scrollWidth'))
   if width==390 and tab in ['Combate','Box']:p.screenshot(path='/workspace/final-'+tab+'-mobile.png')
 print('errors',errors[:8])
 b.close()
