import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'

const server=serve(process.argv.includes('--dist')?'dist':'showcase/offline',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const [width,height] of [[320,568],[390,844],[1366,900]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
   page.setDefaultTimeout(6000)
   await page.clock.setFixedTime(new Date('2026-12-23T10:00:00Z'))
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const title=name=>page.locator('#bill button[data-name="'+name+'"]')
   const text=async id=>(await page.innerText(id)).replace(/\s/g,'')
   const fit=async id=>{
     await page.waitForSelector(id)
     await page.evaluate(()=>document.fonts.ready)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'px '+id)
   }
   async function pick(names,count){
     for(const name of names)await title(name).click()
     assert.equal(await text('#filled'),count+'/6')
   }
   async function inspect(toggle,id){
     await page.click(toggle)
     await fit(id)
     const result=await text(id)
     await page.click(toggle)
     await page.locator(id).waitFor({state:'hidden'})
     return result
   }
   await page.goto(base+'theater.html')
   await fit('#bill')
   await page.click('#seat5')
   assert.match(await title('담보').getAttribute('class'),/\bmatch\b/)
   await page.click('#hint')
   await page.goto(base+'theater.html')
   await pick(['극한직업','국제시장','마당을 나온 암탉'],5)
   const past=await inspect('#pastToggle','#past')
   assert.match(past,/5\/6/)
   assert.match(past,/6\/6/)
   await pick(['국제시장','담보'],6)
   await fit('#vote')
   await page.click('#reset')
   assert.equal(await text('#filled'),'0/6')
   await pick(['완득이','기적','담보'],6)
   assert.match(await inspect('#proofToggle','#facts'),/5,456/)
   assert.match(await inspect('#pastToggle','#past'),/2\/6.*2\/6/)
   await page.click('#vote')
   await fit('#showtime')
   const vote=page.locator('#voteChoices').getByRole('button',{name:'기적',exact:true})
   await vote.click()
   assert.doesNotMatch(await page.innerText('#showtime'),/기적/)
   await page.click('#passVote')
   await vote.click()
   await page.click('#closeVote')
   assert.equal(await page.innerText('#voteWinner'),'기적')
   await page.fill('#showWhen','2025-12-26T19:30')
   assert.ok(await page.isHidden('#saveCalendar'))
   await page.fill('#showWhen','2032-12-26T19:30')
   await fit('#saveCalendar')
   const [file]=await Promise.all([page.waitForEvent('download'),page.click('#saveCalendar')])
   const calendar=await readFile(await file.path(),'utf8')
   assert.match(calendar,/DTSTART:20321226T103000Z/)
   assert.match(calendar,/SUMMARY:.*기적/)
   await page.click('#showtimeClose')
   await page.click('#marathon')
   assert.equal(await text('#filled'),'10/18')
   assert.ok(await page.isHidden('#vote'))
   await page.click('#top')
   assert.equal(await text('#filled'),'16/18')
   await title('국제시장').click()
   await page.click('#hint')
   await title('담보').click()
   assert.equal(await text('#filled'),'17/18')
   await fit('#vote')
   await page.click('#marathon')
   assert.equal(await text('#filled'),'6/6')
   const invitation='#week=2026-12-20&pick=0.1.7&span=3'
   await page.goto(base+invitation)
   await page.waitForURL(base+'theater.html'+invitation)
   await page.waitForFunction(()=>document.querySelector('#filled').textContent==='17/18')
   await page.goto(base+'theater.html#week=2026-12-20&pick=0.1.1&span=3')
   await page.waitForFunction(()=>document.querySelector('#filled').textContent==='0/18')
   await page.goto('about:blank')
   await page.goto(base+'#detective')
   await page.waitForURL(base+'film-card-0.html#detective')
   await fit('#detective')
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'빈자리 극장, 3주 비교, 가족 투표, 한국 시간 일정 파일, 기존 탐정 링크 확인')
 }
}finally{await browser.close();server.close()}
