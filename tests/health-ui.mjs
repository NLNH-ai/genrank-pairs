import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import {serve} from '../scripts/serve.mjs'

const server=serve(process.argv.includes('--dist')?'dist':'live',0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const pending=Promise.withResolvers()
try{
 const page=await browser.newPage({viewport:{width:360,height:780}})
 page.setDefaultTimeout(5000)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 let attempt=0
 await page.route('**/measurement.txt',async route=>{
  switch(++attempt){
   case 1:return route.fulfill({status:204})
   case 2:return route.fulfill({status:503,body:'internal-error'})
   case 3:await pending.promise
  }
  return route.continue()
 })
 await page.goto('http://127.0.0.1:'+server.address().port+'/film-card-0.html')
 const hint='바닷가의 안개 속에서 형사가 찾는 여자'
 async function check(message,label){
  await page.locator('#health span').filter({hasText:message}).waitFor()
  assert.doesNotMatch(await page.innerText('#health'),/internal-error/)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(process.argv.includes('--capture')){
   await mkdir('test-results',{recursive:true})
   await page.screenshot({path:'test-results/health-'+label+'.png'})
  }
 }
 await check(/비어 있어요/,'empty')
 await page.fill('#hint',hint)
 await page.click('#retry')
 await check(/HTTP 503/,'error')
 await page.click('#retry')
 await check(/늦어져요/,'delay')
 assert.ok(await page.isDisabled('#retry'))
 await page.click('#write .start')
 await page.waitForSelector('#previewHint')
 pending.resolve()
 await page.locator('#health').waitFor({state:'hidden'})
 assert.equal(await page.inputValue('#hint'),hint)
 assert.ok(await page.isVisible('#previewHint'))
 assert.equal(attempt,3)
 assert.deepEqual(errors,[])
 console.log('측정 정보 204 → 503 → 지연 중 쪽지 봉인 → 정상 복구와 힌트 보존 확인')
}finally{
 pending.resolve()
 await browser.close()
 server.close()
}
