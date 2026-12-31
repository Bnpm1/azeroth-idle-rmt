from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1366,'height':900})
 p.on('pageerror',lambda e:print(e))
 p.on('console',lambda msg:print(msg.text[:100]) if msg.type in ('warning','error') else None)
 p.goto('http://127.0.0.1:4128',wait_until='networkidle')
 for w,h in [(1366,900),(390,844),(320,740)]:
  p.set_viewport_size({'width':w,'height':h})
  p.click('.guideLink')
  assert p.locator('.guideList button').count()==92
  p.fill('.guide input','Jaina')
  p.wait_for_timeout(450)
  p.screenshot(path='/workspace/guia'+str(w)+'.png')
  p.click('.guide .line button')
  p.fill('.guide input','ZZZZZZ')
  p.click('text=Limpar filtros')
  p.click('.guideArt button:last-child')
  print(w,p.locator('dialog').evaluate('e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]'))
  p.keyboard.press('Escape')
 b.close()
