import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {invitation} from '../src/plan.mjs'

const server=serve(process.argv.includes('--dist')?'dist':'showcase/offline',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const titles=['헤어질 결심','극한직업','살인의 추억']
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const [width,height] of [[320,568],[390,844],[1366,900]]){
   const page=await browser.newPage({viewport:{width,height},timezoneId:'Asia/Seoul',reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(9000)
   await page.clock.install({time:new Date('2026-12-23T19:00:00+09:00')})
   await page.addInitScript(()=>{
     Object.defineProperty(navigator,'clipboard',{value:{
       writeText:async()=>{throw new DOMException('복사 권한 없음','NotAllowedError')}
     }})
   })
   const check=async selector=>{
     await page.waitForSelector(selector)
     await page.evaluate(()=>document.fonts.ready)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'px '+selector)
   }
   await page.goto(base+'film-card-0.html')
   for(const [word,candidates] of [['경찰',[titles[0],'곡성',titles[1]]],['형사',titles]]){
     await page.locator('#edits button').getByText(word,{exact:true}).click()
     await page.click('#quickPick')
     await check('#veto button')
     assert.deepEqual(await page.locator('#veto button').allTextContents(),candidates)
     assert.ok((await page.innerText('.path')).includes(word==='형사'?'‘범인’ → 살인의 추억':'‘수사’ → 극한직업'))
     assert.equal(await page.isVisible('#souvenir'),false)
     assert.ok(await page.evaluate(()=>Object.keys(localStorage).every(k=>!k.startsWith('reel-'))))
     await page.click('#leavePlan')
     await check('#hint')
   }
   await page.fill('#hint','나만의 고유한 문장으로 만든 형사')
   assert.equal(await page.isVisible('#quickPick'),false)
   await page.fill('#hint','')
   for(const [i,title] of titles.entries()){
     if(i<2)await page.locator('#edits').getByRole('button',{name:['형사','범인'][i],exact:true}).click()
     else await page.fill('#hint','비 오는 밤의 사건을 쫓던 두 남자')
     const clue=await page.inputValue('#hint')
     await page.click('#write .start')
     await check('#passPhone')
     await page.click('#passPhone')
     await check('#openFold')
     assert.ok(new URL(page.url()).pathname.endsWith('/note.html'))
     assert.equal(await page.isVisible('#clue'),false)
     assert.equal(await page.isVisible('#guess'),false)
     assert.ok(!(await page.innerText('body')).includes(clue))
     await page.click('#openFold')
     await check('#guess')
     assert.equal(await page.innerText('#clue'),clue)
     assert.ok(!(await page.innerText('body')).includes(title))
     await page.fill('#answer',title)
     await page.click('#guess .ink')
     await check('#reel')
     if(i<2){
       assert.equal(await page.isVisible('#plan'),false)
       await page.click('#continue')
       await page.waitForSelector('#carry')
     }
   }
   assert.deepEqual(await page.locator('#frames li').allTextContents(),titles)
   const persistent=()=>page.evaluate(()=>({url:location.href,storage:{...localStorage}}))
   const before=await persistent()
   const veto=title=>page.locator('#veto button').filter({hasText:title}).click()
   let curtain
   const play=async(first,winner)=>{
     await check('#veto button')
     await veto(first)
     await check('#handoff')
     assert.equal(await page.isVisible('#veto button'),false)
     assert.deepEqual(await persistent(),before)
     // Different first votes must produce indistinguishable handoff screens.
     const screen=await page.innerText('body')
     if(curtain)assert.equal(screen,curtain)
     curtain=screen
     await page.click('#handoff')
     await check('#veto button')
     assert.equal(await page.locator('#veto button:visible:enabled').count(),3)
     assert.equal(await page.locator('#veto button[aria-pressed="true"]').count(),0)
     await veto(titles[2])
     await check('#winner')
     assert.equal(await page.innerText('#winner'),winner)
     assert.deepEqual(await persistent(),before)
   }
   await page.click('#plan')
   await play(titles[0],titles[1])
   const when='2026-12-26T19:30'
   await page.fill('#when',when)
   await page.locator('#when').blur()
   const text=invitation('film',titles[1],when)
   assert.equal(await page.textContent('#invitation'),text)
   await page.click('#inviteCopy')
   await check('#manualInvite')
   assert.equal(await page.inputValue('#manualInvite'),text)
   assert.deepEqual(await persistent(),before)
   await page.click('#replayPlan')
   await play(titles[2],titles[0])
   assert.ok((await page.innerText('#invitation')).includes(titles[0]))
   assert.equal(await page.isVisible('#manualInvite'),false)
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'가리고 폰 건네기, 두 사람의 선택 보호, 적게 언급된 영화 선택, 약속 복사 대안 확인')
 }
}finally{await browser.close();server.close()}
