// Explicit opt-in. Contacts GenRank once per category using the local key.
import assert from 'node:assert/strict'
import {mkdir,readFile,readdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {categories} from '../src/api.mjs'
import {lockPair,solve,bestExchange} from '../src/game.mjs'

const key=process.env.GENRANK_API_KEY
delete process.env.GENRANK_API_KEY
if(!key?.startsWith('grk_'))throw Error('GenRank 키가 필요합니다.')
const files=await readdir('live',{recursive:true,withFileTypes:true})
for(const f of files){
 if(!f.isFile())continue
 const contents=await readFile(f.parentPath+'/'+f.name)
 if(contents.includes(key)||contents.includes('grk_'))throw Error('공개 파일에 키 형식 문자열이 있습니다.')
}
let total=0
const views=[]
for(const [id,[,slug]] of Object.entries(categories)){
 const response=await fetch('https://www.genrank.com/api/v2/categories/'+slug+'/graph?language=ko&nodes=24&min_answers=1&domains=1',{
  headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(20000)
 })
 if(!response.ok)throw Error('검증 요청 오류 '+response.status)
 const raw=await response.json()
 assert.equal(raw.category.key,slug)
 const docs=files.filter(f=>f.name.startsWith(id+'-')&&/^[a-z]+-\d+\.html$/.test(f.name))
 assert.ok(docs.length>0)
 for(const f of docs){
  const html=await readFile('live/'+f.name,'utf8')
  const data=JSON.parse(html.match(/<script type="application\/json" id="data">(.+?)<\/script>/)[1])
  assert.equal(data.week,raw.window.to_week)
  assert.equal(data.source,'https://www.genrank.com/ko-kr/c/'+slug)
  const {board:b}=data
  for(const [i,entity] of b.entities.entries()){
    assert.equal(entity.answers,raw.nodes.find(n=>n.slug===entity.slug&&n.name===b.names[i]).answers)
  }
  for(let a=0;a<6;a++){
   for(let j=a+1;j<6;j++){
    const pair=[a,j].map(i=>raw.nodes.find(n=>n.slug===b.entities[i].slug&&n.name===b.names[i]).id)
    const edge=raw.edges.find(e=>pair.includes(e.a)&&pair.includes(e.b))
    assert.equal(b.weights[a][j],edge?.answers??0)
    assert.equal(b.weights[j][a],b.weights[a][j])
    if(edge){
     assert.equal(b.evidence[a][j].questions,edge.questions)
     assert.equal(b.evidence[a][j].surfaces,edge.surfaces)
    }
    total++
   }
  }
  views.push({path:f.name,board:b})
 }
 console.log(id,raw.window.from_week,raw.window.to_week,docs.length)
}
console.log(total,'verified pairs, no key in output')
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
 const page=await browser.newPage({reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 for(const width of [360,1366]){
  await page.setViewportSize({width,height:850})
  await page.goto(pathToFileURL('live/sticker.html').href)
  await page.evaluate(()=>document.fonts.ready)
  const data=JSON.parse(await page.textContent('#data'))
  if(data.traps){
   const {pairs,ceiling}=lockPair(data.board)
   const {a,b,gain}=bestExchange(data.board,pairs)
   assert.equal(await page.innerText('#total b'),ceiling+'점')
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await sharp(await page.screenshot({fullPage:true})).resize(Math.min(width,1050)).toFile('test-results/home'+width+'.png')
   if(await page.isVisible('#daily')){
    await page.click('#daily')
    assert.ok(await page.isVisible('#letter'))
    if(await page.locator('#choices button').count())await page.locator('#choices button').first().click()
    assert.match(await page.innerText('#answer'),/%/)
    const previous=await page.innerText('#answer')
    await page.reload()
    await page.click('#daily')
    assert.equal(await page.innerText('#answer'),previous)
    assert.equal(await page.locator('#choices button').count(),0)
    assert.ok(await page.evaluate(()=>document.querySelector('#letter').scrollWidth<=document.querySelector('#letter').clientWidth))
    if(width===360)await page.screenshot({path:'test-results/letter.png'})
    await page.click('#seal')
   }
   for(const i of [a,b])await page.locator('.card').nth(i).click()
   assert.equal(await page.innerText('#total b'),(ceiling+gain)+'점')
   assert.match(await page.innerText('#receiptTitle'),/성공/)
   await page.click('#again')
   assert.equal(await page.innerText('#total b'),ceiling+'점')
   await page.click('#solo')
   assert.equal(await page.innerText('#total b'),'? 점')
  }
  for(const {path,board} of views){
   await page.goto(pathToFileURL('live/'+path).href)
   await page.evaluate(()=>document.fonts.ready)
   const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
     [...document.querySelectorAll('.sticker strong')].every(e=>e.scrollWidth<=e.clientWidth+1))
   assert.ok(await fits(),path+' has overflow')
   const capture=async label=>sharp(await page.screenshot({fullPage:true})).resize(Math.min(width,1050)).toFile('test-results/live-'+label+width+'.png')
   if(path==='food-1.html')await capture('start')
   if(path==='food-3.html'||path==='film-2.html'){
    const locked=lockPair(board)
    for(const i of locked.pairs.flat())await page.locator('.card').nth(i).click()
    await page.click('#check')
    assert.equal(await page.innerText('#total b'),locked.ceiling+'점')
    if(locked.ceiling<solve(board).best)await page.click('#compare')
    assert.equal(await page.innerText('#total b'),solve(board).best+'점')
    await page.click('#proof summary')
    assert.equal(await page.locator('#proofRows a').count(),6)
    assert.ok(await fits())
    await capture(path.split('.')[0])
   }
  }
  console.log(width,'all boards fit')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
