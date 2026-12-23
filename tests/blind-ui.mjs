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
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',
     isMobile:width<750,hasTouch:width<750,timezoneId:'Asia/Seoul',locale:'ko-KR'})
   page.setDefaultTimeout(6000)
   await page.clock.setFixedTime(new Date('2026-12-23T10:00:00Z'))
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/*',route=>{
     const request=route.request()
     if(request.url().startsWith(base)&&request.method()==='GET')return route.continue()
     errors.push('투표 중 외부 요청 또는 전송 발생')
     return route.abort()
   })
   const film=name=>page.locator('#choices button[data-film="'+name+'"]')
   const text=async selector=>(await page.innerText(selector)).replace(/\s/g,'')
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('jjakkung-family-v1')??'[]'))
   const capture=async name=>{
     if(process.argv.includes('--capture'))await page.screenshot({path:'test-results/blind-'+name+width+'.png'})
   }
   async function fit(selector){
     await page.waitForSelector(selector)
     await page.evaluate(()=>document.fonts.ready)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'px '+selector)
   }
   async function vote(names,writeIn=false){
     await fit('#choices')
     assert.ok(await page.isDisabled('#seal'))
     assert.equal(await page.locator('#choices [aria-pressed=true]').count(),0)
     assert.equal(await page.inputValue('#entry'),'')
     for(const name of names){
       if(writeIn){
         await page.click('#custom summary')
         await page.fill('#entry',name)
         await page.click('#writeFilm button')
         await fit('#written')
         assert.ok(await page.isHidden('#entry'))
         assert.ok((await page.innerText('#written')).includes(name))
       }else{
         await film(name).click()
         assert.equal(await film(name).getAttribute('aria-pressed'),'true')
       }
     }
     assert.ok(await page.isEnabled('#seal'))
     await page.click('#seal')
     await fit('#handover')
     assert.ok(await page.isHidden('#choices'))
     for(const name of names)assert.ok(!(await page.innerText('#handover')).includes(name))
   }
   async function compare(first,second,writeIn=false){
     await page.goto(base)
     await vote(first,writeIn)
     await page.click('#pass')
     await vote(second,writeIn)
     await page.click('#reveal')
     await fit('#result')
     assert.equal(await page.locator('#strip button').count(),6)
   }
   await page.goto(base)
   await fit('#example')
   await capture('start')
   assert.ok(await page.locator('#seal').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'첫 화면에서 투표 가능 '+width)
   await page.click('#experiment')
   await page.locator('#exclude button').last().click()
   await fit('#loss')
   const pair=await text('#pair')
   assert.match(pair,/1\/20/)
   await page.click('#broaden')
   await fit('#boundary')
   assert.match(await text('#boundary'),/71\.9%/)
   await page.click('#another')
   assert.notEqual(await text('#pair'),pair)
   await page.click('#tryPair')
   await fit('#result')
   assert.equal(await page.locator('#strip .split').count(),1)
   assert.equal(await page.locator('#strip .together').count(),0)
   assert.equal(await page.getAttribute('#answer6','aria-pressed'),'true')
   await page.click('#chooseMovie')
   await fit('#example')
   await page.click('#example')
   await fit('#result')
   await capture('example')
   assert.deepEqual(await saved(),[])
   await page.click('#chooseMovie')
   await film('담보').click()
   await film('완득이').click()
   await film('기적').click()
   await film('국제시장').click()
   assert.match(await text('#notice'),/세편/)
   await page.click('#seal')
   await page.click('#undo')
   assert.equal(await page.locator('#choices [aria-pressed=true]').count(),0)
   assert.ok(await page.isDisabled('#seal'))
   assert.deepEqual(await saved(),[])

   // Neither zero shared films nor several equally popular films is a decision.
   await compare(['기적'],['담보'])
   assert.deepEqual(await saved(),[])
   await compare(['기적','담보'],['기적','담보'])
   assert.deepEqual(await saved(),[])

   await compare(['극한직업','담보'],['국제시장','담보'])
   await capture('result')
   assert.deepEqual(await saved(),[])
   await page.click('#answer2')
   await fit('#explain')
   assert.match(await text('#explain'),/극한직업/)
   assert.match(await text('#explain'),/국제시장/)
   await page.click('#answer5')
   assert.match(await text('#explain'),/담보/)
   await page.click('#comparison')
   await fit('#historyTable')
   assert.match(await text('#historyTable'),/12[./]13/)
   await page.click('#proof summary')
   await fit('#counter')
   assert.match(await text('#counter'),/210\/210/)
   await page.locator('#exclude button').last().click()
   assert.match(await text('#counter'),/190\/210/)
   await page.click('#chooseMovie')
   await fit('#receipt')
   assert.match(await text('#winner'),/담보/)
   const record=(name,count)=>({id:'family',week:'2026-12-20',name,names:[name],count,watched:false})
   assert.deepEqual(await saved(),[record('담보',2)])
   const [file]=await Promise.all([page.waitForEvent('download'),page.click('#calendar')])
   const calendar=await readFile(await file.path(),'utf8')
   assert.match(calendar,/SUMMARY:.*담보/)
   assert.match(calendar,/DTSTART:20261226T103000Z/)
   assert.doesNotMatch(calendar,/극한직업|국제시장/)
   await page.click('#records')
   await page.waitForURL(base+'theater.html#familyShelf')
   await page.reload()
   await fit('#familyShelf')
   assert.equal(await text('#selection h2'),'담보')
   assert.equal(await text('#changeBefore'),'2/6')

   // The group chose a real write-in, but no matching title was extracted.
   const unknown='테스트용우리집영화'.repeat(4)
   await compare([unknown],[unknown],true)
   assert.deepEqual(await saved(),[record('담보',2)])
   await page.click('#chooseMovie')
   await fit('#receipt')
   assert.deepEqual(await saved(),[record(unknown,0),record('담보',2)])
   await page.click('#records')
   await fit('#familyShelf')
   assert.equal(await text('#selection h2'),unknown)
   assert.equal(await text('#changeBefore'),'0/6')
   assert.match(await text('#waiting'),/12\/27/)

   if(width===390){
     await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{
       get(){throw new DOMException('저장 차단','SecurityError')}
     }))
     await compare(['담보'],['담보'])
     await page.click('#chooseMovie')
     await fit('#receipt')
     assert.match(await text('#status'),/못|불가|실패|차단|없|않/)
     assert.ok(await page.isEnabled('#calendar'))
   }
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'비공개 투표, 답변별 차이, 조합 실험, 한 편 저장, 직접 입력과 미측정 구분 확인')
 }
}finally{await browser.close();server.close()}
