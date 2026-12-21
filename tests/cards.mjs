import {chromium} from 'playwright'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
const server=serve('live',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const width of [390,1366,320,768]){
   const page=await browser.newPage({viewport:{width,height:width===1366?895:844}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(4000)
   await page.goto(base)
   await page.evaluate(()=>document.fonts.ready)
   const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await fits()
   const shot=name=>page.screenshot({path:'test-results/'+name+width+'.png'})
   await shot('deck')
   const data=JSON.parse(await page.textContent('#deck'))
   await page.click('#tokens button:last-child')
   assert.equal(await page.locator('#marks .hit').count(),data.cards[0].hits.filter(n=>n&3).length)
   await page.fill('#sentence',data.cards[0].name)
   await page.click('#practice button')
   assert.match(await page.innerText('#verdict'),/앗/)
   await page.fill('#sentence','안개가 낀 바닷가를 떠올려 봐요')
   await page.click('#practice button')
   assert.match(await page.innerText('#verdict'),/통과/)
   if(width===390){
     const pdf=await page.pdf({preferCSSPageSize:true,path:'test-results/print.pdf'})
     const pages=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)
     assert.equal(pages.length,Math.ceil(data.cards.length/6))
   }
   await page.click('#begin')
   assert.ok(!await page.locator('#setup').isVisible())
   for(let t=0;t<2;t++){
     assert.equal(await page.locator('#round .card').count(),0)
     await page.click('#round .start')
     await fits()
     if(!t)await shot('round')
     for(let i=0;i<Math.floor(data.cards.length/2);i++)await page.click(t?'.judge button:last-child':'.judge button:first-child')
   }
   assert.match(await page.innerText('#round'),/파랑 팀 승리/)
   await page.reload()
   assert.ok(await page.isVisible('#retryMiss'))
   await page.click('#retryMiss')
   assert.match(await page.innerText('#round'),/설명자/)
   await page.goto(base+'games.html')
   await fits()
   await page.click('.arrows a:last-child')
   assert.equal(await page.locator('.card h2').count(),1)
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'practice, round, privacy, replay OK')
 }
 const p=await browser.newPage()
 await p.clock.install()
 await p.goto(base)
 await p.click('#begin')
 await p.click('#round .start')
 await p.clock.fastForward(61000)
 assert.match(await p.innerText('#round'),/파랑 팀 차례/)
 assert.equal(await p.locator('#round .card').count(),0)
 console.log('timer OK')
}finally{await browser.close();server.close()}
