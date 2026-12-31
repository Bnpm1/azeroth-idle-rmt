from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1366,'height':900})
 p.on('pageerror',lambda e:print(e))
 p.on('console',lambda msg:print(msg.text[:100]) if msg.type in ('warning','error') else None)
 p.goto('http://127.0.0.1:5178',wait_until='networkidle')
 for i,(w,h) in enumerate([(1366,900),(390,844),(320,740),(1024,768),(1440,900)]):
  p.set_viewport_size({'width':w,'height':h})
  p.locator('.portraits button').nth(i).click()
  p.wait_for_timeout(400)
  assert p.locator(".trio canvas:visible").count()==3
  print(w,p.evaluate('[document.documentElement.scrollWidth,document.documentElement.scrollHeight]'))
  p.screenshot(path='/workspace/devhome'+str(w)+'.png',full_page=True)
 p.locator('button.switch').click()
 p.locator('.passField button').click()
 assert p.locator('#password').get_attribute('type')=='text'
 p.locator('button.switch').click()
 assert p.locator('#password').get_attribute('type')=='password'
 b.close()
