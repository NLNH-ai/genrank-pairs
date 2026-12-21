import {chromium} from 'playwright'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
import {match,census} from '../src/lunch.mjs'
const server=serve('live',0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const url='http://127.0.0.1:'+server.address().port+'/lunch.html'
await mkdir('test-results',{recursive:true})
try{
 for(const width of [390,1366,320,768]){
 const page=await browser.newPage({viewport:{width,height:width===1366?910:844},reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(4000)
 await page.goto(url)
 await page.evaluate(()=>document.fonts.ready)
 const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.options button')].every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth))
 const check=async()=>assert.ok(await fit(),width+' overflow')
 const snapshot=name=>page.screenshot({path:'test-results/'+name+width+'.png'})
 const data=JSON.parse(await page.textContent('#orders'))
 assert.equal(data.weeks.length,4)
 assert.ok(data.weeks.every(w=>w.matrix.length===data.models.length))
 if(width===390)console.log(data.models,census(data))
 await check()
 await snapshot('lunch')
 const choose=async code=>{
  for(const [i,item] of Array.from(code).entries())await page.click('[data-menu="'+i+'"][data-item="'+item+'"]')
 }
 await choose(data.code)
 await check()
 assert.equal(await page.innerText('.winner'),match(data.weeks[0],data.code).leaders.map(i=>data.models[i]).join(' + '))
 await snapshot('print')
 await page.click('#result summary')
 assert.equal(await page.locator('.week').count(),4)
 await check()
 await page.click('#result summary')
 if(await page.isVisible('.flip')){
   const before=await page.innerText('.winner')
   await page.click('.flip')
   assert.notEqual(await page.innerText('.winner'),before)
 }
 await page.click('#share')
 const link=(await page.evaluate(()=>navigator.clipboard.readText())).split(' ').pop()
 assert.ok(link.startsWith(url+'?week='))
 await page.goto(link)
 await page.click('#replay')
 assert.match(await page.innerText('#result'),/친구와 3개/)
 await page.click('#edit')
 await page.click('#reset')
 await page.click('.print .example')
 await page.click('.source')
 assert.ok(await page.locator('#proof').evaluate(e=>e.open))
 await page.goto(url+'?week=old&friend=031')
 assert.match(await page.innerText('#guide'),/만료/)
 assert.deepEqual(errors,[])
 console.log(width,'order, comparison, replay, links ok')
 await page.close()
 }
}finally{await browser.close();server.close()}
