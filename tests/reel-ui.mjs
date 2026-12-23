import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {serve} from '../scripts/serve.mjs'

const server=serve(process.argv.includes('--dist')?'dist':'live',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const film=base+'film-card-0.html'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const [width,height] of [[320,568],[390,844],[1366,900]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(9000)
   const check=async label=>{
     await page.evaluate(()=>document.fonts.ready)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label)
     if(width===390)await page.screenshot({path:'test-results/'+label+'.png'})
   }
   await page.clock.install({time:new Date('2026-12-23T23:50:00+09:00')})
   await page.goto(film)
   const sample=name=>page.locator('#edits').getByRole('button',{name,exact:true}).click()
   await sample('경찰')
   assert.match(await page.innerText('#target'),/곡성/)
   assert.match(await page.innerText('#proof'),/3\/6/)
   await check('police')
   await sample('형사')
   assert.match(await page.innerText('#target'),/극한직업/)
   assert.match(await page.innerText('#proof'),/3\/11/)
   await check('officer')
   const titles=['헤어질 결심','극한직업','살인의 추억']
   for(const [i,title] of titles.entries()){
     if(i===1)await sample('범인')
     if(i===2)await page.fill('#hint','비 오는 밤의 사건을 쫓던 두 남자')
     await page.click('#write .start')
     await page.click('#previewHint')
     await page.waitForSelector('#guess')
     assert.ok(!(await page.innerText('body')).includes(title))
     assert.ok(!await page.isVisible('#reel'))
     if(i)assert.ok(!decodeURIComponent(page.url()).includes('안개'))
     await page.fill('#answer',title)
     await page.click('#guess .ink')
     await page.waitForSelector('#reel')
     assert.deepEqual((await page.locator('#frames li').allTextContents()).slice(0,i+1),titles.slice(0,i+1))
     assert.equal(await page.isVisible('#souvenir'),i===2)
     if(i<2){
       await check('answer'+i)
       await page.click('#continue')
       await page.waitForSelector('#extraWord')
       assert.equal(await page.innerText('#extraWord'),['형사','범인'][i])
     }
   }
   await page.locator('#souvenir').scrollIntoViewIfNeeded()
   await check('three')
   const download=page.waitForEvent('download')
   await page.click('#souvenir')
   const file=await download
   const info=await sharp(await file.path()).metadata()
   assert.deepEqual([info.width,info.height,info.format],[900,1350,'png'])
   if(width===390)await file.saveAs('test-results/ticket.png')
   await page.goto(film)
   assert.equal(await page.isVisible('#encore'),false)
   await page.clock.fastForward(11*60000)
   await page.waitForSelector('#encore button')
   assert.equal(await page.locator('#encore button').count(),3)
   await check('encore')
   await page.locator('#encore button').filter({hasNotText:'극한직업'}).first().click()
   assert.ok(await page.isVisible('#encore button:disabled'))
   await page.locator('#encore button').getByText('극한직업',{exact:true}).click()
   await page.click('#encore a')
   assert.equal(await page.innerText('.card h2'),'극한직업')
   await page.goto(film)
   assert.equal(await page.isVisible('#encore'),false)
   await page.goto(base+'question-baby-boardgames-best-memory-games.html')
   await check('question')
   assert.match(await page.innerText('body'),/스플렌더/)
   await page.locator('.slip a').click()
   await page.waitForSelector('#focus[aria-pressed="true"]')
   assert.equal(await page.innerText('.card h2'),'스플렌더')
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'두 갈래 힌트, 정답 가림, 세 번의 릴레이, 기념표 내려받기, 질문에서 구별 조합 출제 확인')
 }
}finally{await browser.close();server.close()}
