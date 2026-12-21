import {chromium} from 'playwright'
import sharp from 'sharp'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'

const server=serve('preview',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
await mkdir('test-results',{recursive:true})
try{
 const offline=await browser.newPage()
 await offline.goto(pathToFileURL('preview/index.html').href)
 await offline.locator('.card').first().click()
 assert.equal(await offline.locator('.picked').count(),1)
 await offline.close()
 for(const width of [1366,390,320,768]){
  const page=await browser.newPage({viewport:{width,height:width>1000?768:844},permissions:['clipboard-read','clipboard-write']})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(3500)
  await page.goto(base)
  await page.evaluate(()=>document.fonts.ready)
  async function snapshot(name){
    await sharp(await page.screenshot({fullPage:true})).resize(Math.min(width,1000)).png().toFile('test-results/'+name+width+'.png')
  }
  await snapshot('start')
  assert.equal(await page.locator('.card').count(),6)
  assert.ok(await page.locator('#check').isDisabled())
  await page.click('#help')
  await page.click('#close')
  const choose=i=>page.locator('.card').nth(i).click()
  for (const i of [0,1,0])await choose(i)
  assert.equal(await page.locator('.card[aria-pressed=true]').count(),0)
  for(const i of [0,1,2,3,4,5])await choose(i)
  await page.click('#check')
  assert.match(await page.innerText('#total'),/28점/)
  await page.click('#compare')
  assert.match(await page.innerText('#total'),/74점/)
  await snapshot('receipt')
  const file=page.waitForEvent('download')
  await page.click('#save')
  const card=await sharp(await (await file).path()).metadata()
  assert.equal(card.width,1080)
  assert.equal(card.height,1350)
  await page.click('#share')
  const url=(await page.evaluate(()=>navigator.clipboard.readText())).split(' ').pop()
  assert.ok(url.includes('beat=28&w=practice'))
  await page.goto(url)
  assert.match(await page.innerText('#status'),/28점/)
  await page.click('a[href="film-1.html"]')
  assert.match(await page.title(),/한국 영화/)
  await page.click('a[href="play-1.html"]')
  assert.match(await page.title(),/보드게임/)
  await choose(4)
  await page.click('#reset')
  assert.equal(await page.locator('.card[aria-pressed=true]').count(),0)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  await page.close()
  console.log(width,'ok')
 }
}finally{await browser.close();server.close()}
