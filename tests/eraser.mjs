import {chromium} from 'playwright'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
const server=serve('live',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const [width,height] of [[390,844],[320,568],[375,667],[430,932],[1366,860]]){
   const page=await browser.newPage({viewport:{width,height}})
   page.setDefaultTimeout(4000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(base+'eraser.html')
   const n=await page.locator('nav a').count()
   assert(n>1)
   const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   for(let i=0;i<n;i++){
     await page.evaluate(()=>document.fonts.ready)
     const {c,index}=JSON.parse(await page.textContent('#case'))
     assert.equal(index,i)
     await fits()
     if(!i)await page.screenshot({path:'test-results/eraser'+width+'.png'})
     const btn=await page.locator('[data-pick]').last().boundingBox()
     assert.ok(btn.y+btn.height<=height,JSON.stringify({width,i,btn}))
     await page.click('[data-pick="'+Number(c.clue.hits[1]>0)+'"]')
     assert.match(await page.innerText('#verdict'),/맞혔어요/)
     await fits()
     if(!i)await page.screenshot({path:'test-results/solved'+width+'.png'})
     await page.locator('[data-word]').last().click()
     assert.equal(await page.locator('.score .hit').count(),c.terms.at(-1).hits.reduce((a,b)=>a+b))
     await page.click('#next')
     await page.locator('#progress').filter({hasText:'첫 추리 정답'}).waitFor()
   }
   assert.match(await page.innerText('#progress'),new RegExp('정답 '+n+'건'))
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,n,'cases, choices, facts, progress OK')
 }
}finally{await browser.close();server.close()}
