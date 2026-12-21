from pathlib import Path
import os
from playwright.sync_api import sync_playwright
out=Path(os.getenv('EVIDENCE','../evidence'))
out.mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':820,'height':550})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.goto('http://localhost:3000/')
 page.wait_for_selector('body.live',timeout=60000)
 page.evaluate("document.getElementById('services').scrollIntoView({behavior:'instant'})")
 page.wait_for_timeout(4200)
 for i,tool in enumerate(['clipper','combination','razor','scissors']):
  page.locator('#services .line button:first-child').nth(i).focus()
  page.wait_for_timeout(2800)
  page.screenshot(path=str(out/(tool+'.png')),timeout=60000)
  print('Rendered',tool)
 page.evaluate("document.getElementById('book').scrollIntoView({behavior:'instant'})")
 page.wait_for_timeout(3700)
 page.screenshot(path=str(out/'chair-return.png'),timeout=60000)
 print('Rendered booking section')
 assert not errors,errors
 print('PASS No uncaught errors or console errors during WebGL transitions')
 browser.close()
