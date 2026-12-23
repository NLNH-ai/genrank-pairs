import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'

const server=serve(process.argv.includes('--dist')?'dist':'showcase/offline',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const {counts}=JSON.parse(await readFile('examples/archive.json','utf8'))
const next={week:'2026-12-27',counts:{...counts,family:{...counts.family,'담보':1}}}
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const [width,height] of [[320,568],[390,844],[1366,900]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
   page.setDefaultTimeout(6000)
   await page.clock.setFixedTime(new Date('2026-12-23T10:00:00Z'))
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const text=async id=>(await page.innerText(id)).replace(/\s/g,'')
   async function fit(id){
     await page.waitForSelector(id)
     await page.evaluate(()=>document.fonts.ready)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'px '+id)
   }
   async function vote(name,blocked=false){
     assert.equal(await text('#filled'),'6/6')
     await page.click('#vote')
     const choice=page.locator('#voteChoices').getByRole('button',{name,exact:true})
     await choice.click()
     await page.click('#passVote')
     await choice.click()
     await page.click('#closeVote')
     await fit('#savedChoice')
     assert.equal(await text('#voteWinner'),name)
     if(blocked){
       assert.match(await text('#savedChoice'),/못|안돼|않|차단|불가|없/)
       assert.ok(await page.isEnabled('#copyPlan'))
       return
     }
     assert.match(await text('#savedChoice'),/기록|저장/)
     await page.click('#returnToHall')
     await page.locator('#showtime').waitFor({state:'hidden'})
     await page.waitForURL(base+'theater.html#familyShelf')
     await fit('#familyShelf')
     assert.ok((await text('#familyShelf')).includes(name))
   }
   async function change(before,after){
     await page.locator('#changeAfter').filter({hasText:new RegExp(after+'\\s*/\\s*6')}).waitFor()
     assert.ok((await text('#changeBefore')).includes(before+'/6'))
     await fit('#familyShelf')
   }
   await page.goto(base+'previous-family.html')
   await fit('#bill')
   await page.click('#top')
   await vote('극한직업')
   await change(4,3)
   await page.goto(base+'index.html#familyShelf')
   await page.waitForURL(base+'theater.html#familyShelf')
   await change(4,3)
   await page.click('#restoreCast')
   assert.equal(await text('#filled'),'3/6')
   await page.reload()
   await change(4,3)
   await page.click('#reset')
   for(const name of ['극한직업','마당을 나온 암탉','담보'])await page.click('#bill button[data-name="'+name+'"]')
   await vote('담보')
   assert.match(await text('#waiting'),/12\/27/)
   await page.click('#historyToggle')
   assert.match(await text('#familyShelf'),/극한직업/)
   await fit('#watched')
   await page.click('#watched')
   assert.equal(await page.getAttribute('#watched','aria-pressed'),'true')
   await page.reload()
   await fit('#watched')
   assert.equal(await page.getAttribute('#watched','aria-pressed'),'true')

   await page.route('**/weekly.txt*',route=>route.fulfill({json:{version:1,weeks:[next]}}))
   await page.clock.setFixedTime(new Date('2026-12-28T10:00:00Z'))
   await page.reload()
   await change(2,1)
   await fit('#fresh summary')
   await page.click('#fresh summary')
   await fit('#fresh button')
   assert.doesNotMatch(await text('#fresh'),/담보/)
   await page.click('#forgetFilm')
   await page.click('#confirmForget')
   await page.reload()
   assert.match(await text('#familyShelf'),/극한직업/)
   assert.doesNotMatch(await text('#familyShelf'),/담보/)
   await page.click('#lastCast')
   assert.equal(await text('#filled'),'3/6')
   await page.click('#fresh summary')
   const newest=page.locator('#fresh button').first()
   const saved=(await newest.innerText()).split(' · ')[0]
   await newest.click()
   assert.equal(await page.innerText('#selection h2'),saved)
   assert.match(await text('#waiting'),/01\/03/)
   await page.reload()
   await fit('#selection h2')
   assert.equal(await page.innerText('#selection h2'),saved)

   if(width===390){
     await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{
       get(){throw new DOMException('저장 차단','SecurityError')}
     }))
     await page.goto(base+'previous-family.html')
     await page.click('#top')
     await vote('극한직업',true)
   }
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'지난주 투표, 이번 주 조합 복원, 관람 기록, 모의 다음 주 비교, 한 건 삭제 확인')
 }
}finally{await browser.close();server.close()}
