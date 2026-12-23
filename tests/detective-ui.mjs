import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {serve} from '../scripts/serve.mjs'

const server=serve(process.argv.includes('--dist')?'dist':'live',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 for(const width of [320,390,1280]){
   await page.setViewportSize({width,height:844})
   for(const path of ['film-card-0.html','games.html']){
     await page.goto(base+path)
     const {cards,theme}=JSON.parse(await page.textContent('#deck'))
     const box=page.locator('#detective')
     const choice=box.locator('select')
     const index=Number(await choice.inputValue())
     const lead=cards[index]
     await box.getByRole('button',{name:lead.covered+'개',exact:true}).click()
     assert.match(await box.innerText('.det-score'),/맞았어요/)
     assert.equal(await box.locator('.det-row').count(),lead.focus?2:1)
     assert.equal(await box.locator('.det-dots').first().locator('i').count(),lead.covered+lead.other)
     await box.locator('summary').click()
     assert.equal(await box.locator('details a').count(),cards.filter(c=>c.total===c.covered).length+1)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
     const another=(index+1)%cards.length
     await choice.selectOption(String(another))
     assert.ok(await box.locator('.det-result').isHidden())
     const wrong=box.getByRole('button').filter({hasNotText:new RegExp('^'+cards[another].covered+'개$')})
     await wrong.first().click()
     assert.match(await box.innerText('.det-score'),/정답은/)
     await choice.selectOption(String(index))
     await box.getByRole('button',{name:lead.covered+'개',exact:true}).click()
     await box.locator(lead.focus?'.det-focus':'.det-basic').click()
     const terms=(lead.focus||lead).terms.map(t=>t.word)
     assert.deepEqual(await page.locator('#words .word').allTextContents(),terms)
     await page.fill('#hint',terms[0]+' 단어를 피해야겠어요')
     assert.ok((await page.innerText('#notice')).includes(terms[0]))
     console.log(theme,width,'탐정 퀴즈, 검산, 조합별 금지어 인계 확인')
   }
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 server.close()
}
