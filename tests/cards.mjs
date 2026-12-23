import {chromium} from 'playwright'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
const server=serve(process.argv.includes('--dist')?'dist':'live',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 for(const width of [390,1366,320,768]){
   const page=await browser.newPage({viewport:{width,height:width===1366?895:844}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(4000)
   await page.goto(base+'film-card-0.html')
   await page.evaluate(()=>document.fonts.ready)
   const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await fits()
   const shot=name=>page.screenshot({path:'test-results/'+name+width+'.png'})
   await shot('deck')
   assert.equal(await page.locator('#write').count(),1)
   assert.equal(await page.locator('#case').count(),0)
   assert.equal(await page.getAttribute('header .logo','href'),'index.html')
   assert.equal(await page.innerText('footer a[href="theater.html"]'),'빈자리 극장')
   await page.locator('footer a[href="eraser.html"]').click()
   assert.equal(await page.locator('[data-pick]').count(),2)
   await page.locator('header a[href="film-card-0.html"]').click()
   assert.equal(await page.locator('#write').count(),1)
   await page.click('.jump')
   await shot('analysis')
   await page.click('#finding a')
   await page.waitForSelector('#focus[aria-pressed="true"]')
   assert.equal(await page.getAttribute('#focus','aria-pressed'),'true')
   const choice=JSON.parse(await page.textContent('#deck'))
   const pick=choice.cards[choice.active]
   assert.deepEqual(await page.locator('#words .word').allTextContents(),pick.focus.terms.map(t=>t.word))
   const allowed=pick.terms.find(t=>!pick.focus.terms.some(f=>f.word===t.word)).word
   await page.fill('#hint',allowed+' 떠올리면 알 수 있어요')
   await page.click('#regular')
   assert.match(await page.innerText('#notice'),/바꿀 말/)
   await page.click('#focus')
   await page.click('#write .start')
   await page.click('#previewHint')
   await page.click('#reveal')
   assert.ok((await page.innerText('#rulesNote')).includes(pick.focus.terms[0].word))
   await page.goto(base+'film-card-0.html')
   assert.match(await page.innerText('#progress'),/1 \/ /)
   await page.evaluate(()=>localStorage.clear())
   await page.reload()
   const data=JSON.parse(await page.textContent('#deck'))
   const dates=await page.locator('#dates span').allTextContents()
   assert.equal(new Set(dates).size,7)
   assert.ok(dates.every(v=>/^[0-3][0-9]$/.test(v)))
   await page.fill('#hint',data.cards[0].name)
   await page.click('#write .start')
   assert.ok(!await page.isVisible('#previewHint'))
   await page.fill('#hint','바닷가의 안개 속에서 형사가 찾는 여자')
   await page.click('#write .start')
   await page.click('#previewHint')
   assert.ok(!(await page.innerText('body')).includes(data.cards[0].name))
   await page.fill('#answer',data.cards[0].name)
   await page.click('#guess .ink')
   assert.match(await page.innerText('#reply'),/정답/)
   await shot('note')
   await page.click('#back')
   assert.equal(await page.innerText('#streak'),'1일 연속')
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
 const small=await browser.newPage()
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932]]){
   await small.setViewportSize({width,height})
   for(const path of ['film-card-0.html','games.html']){
     await small.goto(base+path)
     const {theme,cards}=JSON.parse(await small.textContent('#deck'))
     for(let i=0;i<cards.length;i++){
       if(i)await small.goto(base+theme+'-card-'+i+'.html')
       const result=await small.evaluate(async()=>{
         await document.fonts.ready
         const bottom=document.querySelector('#write .start').getBoundingClientRect().bottom
         const hint=document.querySelector('#hint').getBoundingClientRect().height
         const source=['#sourceLine','.jump span'].some(sel=>document.querySelector(sel).getBoundingClientRect().width>0)
         const link=document.querySelector('#sourceLine').getBoundingClientRect()
         const [prev,next]=[...document.querySelectorAll('.arrows a')].map(a=>a.getBoundingClientRect())
         const overlap=Boolean(link.width&&(prev.right>link.left||next.left<link.right))
         return {overflow:document.documentElement.scrollWidth-innerWidth,below:Math.ceil(bottom-innerHeight),hint,source,overlap}
       })
       assert.ok(!result.overflow&&!result.overlap&&result.below<=0&&result.hint>=44&&result.source,JSON.stringify({width,i,theme,result}))
     }
   }
   console.log(width,'all cards fit')
 }
 const p=await browser.newPage()
 await p.clock.install()
 await p.goto(base+'film-card-0.html')
 await p.click('#begin')
 await p.click('#round .start')
 await p.clock.fastForward(61000)
 assert.match(await p.innerText('#round'),/파랑 팀 차례/)
 assert.equal(await p.locator('#round .card').count(),0)
 console.log('timer OK')
}finally{await browser.close();server.close()}
