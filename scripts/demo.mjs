import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {once} from 'node:events'
import {mkdir,readFile} from 'node:fs/promises'
import {serve} from './serve.mjs'
import {createStudio,encode} from './demo-studio.mjs'

const practice=process.argv.includes('--practice')
const dir=practice?'preview':process.argv.includes('--live')?'live':'dist'
const server=serve(dir,0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const base='http://127.0.0.1:'+server.address().port
let recording
try{
 recording=await (practice?stickers():movieNight())
}finally{
 await browser.close()
 server.close()
}
await encode(recording,process.argv.includes('--publish'),practice)

async function movieNight(){
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,
   isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'Asia/Seoul',locale:'ko-KR'})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.clock.install({time:new Date('2026-12-23T19:00:00+09:00')})
 await page.goto(base)
 const {week}=JSON.parse(await page.textContent('#deck'))
 const studio=await createStudio(browser,base,week)
 const button=(group,name)=>page.locator(group).getByRole('button',{name,exact:true})
 const sample=word=>button('#edits',word)
 const veto=title=>page.locator('#veto button').filter({hasText:title})
 const first='헤어질 결심',second='극한직업',third='살인의 추억'
 let chapter='한 대로 둘이서'
 // A cut is an unmodified mobile screen followed by the actual control activation.
 async function cut(seconds,title,caption,action=null,name){
   const control=typeof action==='string'?page.locator(action):action
   if(control)await control.waitFor({state:'visible'})
   await page.evaluate(()=>document.fonts.ready)
   if(control)await control.evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}))
   const box=control&&await control.boundingBox()
   const point=box&&{x:box.x+box.width*.78,y:box.y+box.height*.6}
   if(point)assert.ok(point.x<=390&&point.y<=844&&point.x>=0&&point.y>=0,title)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),title)
   const shot=await page.screenshot({animations:'disabled',caret:'hide'})
   console.log((studio.times.reduce((a,b)=>a+b,0)/25).toFixed(2),title.replace('\n',' '))
   await studio.capture(shot,chapter,title,caption,seconds,{point,name})
   if(control)await control.click()
 }
 async function open(){
   await page.click('#passPhone')
   await page.click('#openFold')
 }
 await cut(3.2,'우리 뭐 볼까?','세 편을 이어 맞힌 뒤,\n같이 볼 한 편을 정해요.',sample('경찰'),'card')
 chapter='힌트 한 줄'
 assert.match(await page.innerText('#target'),/곡성/)
 assert.match(await page.innerText('#proof'),/3\/6/)
 await cut(3.4,'경찰로 끝내면\n다음은 곡성','곡성 관련 AI 답변 6개 중\n3개에 ‘경찰’이 나왔어요.',sample('형사'),'police')
 assert.match(await page.innerText('#target'),/극한직업/)
 assert.match(await page.innerText('#proof'),/3\/11/)
 assert.ok(await page.isVisible('#quickPick'))
 await cut(3.4,'형사로 바꾸면\n극한직업','여기선 11개 중 3개에 ‘형사’가\n나왔어요. 쪽지로 이어 볼까요?','#write .start','officer')
 await cut(2.4,'쪽지를 봉인해요','멀리 있다면 링크를 보내고,\n옆에 있다면 폰을 건네요.','#passPhone','sealed')
 chapter='첫 번째 쪽지'
 await page.waitForSelector('#openFold')
 assert.equal(await page.isVisible('#clue'),false)
 await cut(2.2,'친구 차례!','폰을 넘기는 동안\n힌트도 정답도 안 보여요.','#openFold','fold')
 await cut(1.8,'이 영화는?','안개 속에서 여자를 뒤쫓는 형사.')
 await page.fill('#answer',first)
 await cut(1.4,'이 영화는?','안개 속에서 여자를 뒤쫓는 형사.','#guess .ink')
 await cut(3.4,'내가 쓴 형사,\n친구는 금지!','다음 쪽지를 쓸 때는\n이 말까지 피해야 해요.','#continue','note')
 chapter='두 번째 쪽지'
 assert.equal(await page.innerText('#extraWord'),'형사')
 await cut(1.9,'극한직업을\n설명할 차례','금지어가 네 개로 늘었어요.',null,'relay')
 await page.fill('#hint','형사가 닭을 튀기는 이야기')
 await cut(2,'이런, 걸렸다!','‘형사’를 빼고 다시 써 볼게요.')
 await page.fill('#hint','닭을 튀기며 범인을 기다리는 사람들')
 assert.match(await page.innerText('#target'),/살인의 추억/)
 await cut(2.6,'닭을 튀기며\n범인을 기다려요','이번엔 ‘범인’이 넘어가요.','#write .start')
 await open()
 await page.fill('#answer',second)
 await cut(1.5,'두 번째 정답!','이제 한 편 남았어요.','#guess .ink')
 await cut(1.9,'다음은\n살인의 추억','‘범인’ 없이 설명할 수 있을까요?','#continue')
 chapter='세 번째 쪽지'
 assert.equal(await page.innerText('#extraWord'),'범인')
 await page.fill('#hint','비 오는 밤의 사건을 쫓던 두 남자')
 await cut(2.3,'비 오는 밤의\n사건을 쫓던 두 남자','마지막 한 줄을 봉인해요.','#write .start')
 await open()
 await page.fill('#answer',third)
 await cut(1.5,'마지막 정답은…','살인의 추억!','#guess .ink')
 assert.deepEqual(await page.locator('#frames li').allTextContents(),[first,second,third])
 const download=page.waitForEvent('download')
 await cut(2.5,'세 컷 완성','우리가 맞힌 세 편을\n기념표로 저장할 수 있어요.','#souvenir','three')
 const ticket=await readFile(await (await download).path())
 await studio.capture(ticket,chapter,'우리 둘의 영화표','이 세 편 중에\n오늘 볼 영화가 있어요.',2.4,{name:'ticket',poster:true})
 chapter='둘이 고르는 한 편'
 await cut(2.1,'뭘 볼지\n아직 모른다면?','각자 한 편씩 지워요.','#plan')
 await cut(2.7,'나는 이걸 뺄래','오늘은 헤어질 결심을\n빼 볼게요.',veto(first),'choose')
 await cut(2.2,'선택은 비밀','화면을 가리고\n친구에게 건네요.','#handoff','handoff')
 await cut(2.6,'친구도 한 편을\n지워요','친구는 살인의 추억을 뺐어요.',veto(third))
 assert.equal(await page.innerText('#winner'),second)
 await page.fill('#when','2026-12-26T19:30')
 await page.locator('#when').blur()
 assert.match(await page.innerText('#invitation'),/19:30/)
 await cut(3.6,'토요일 저녁,\n극한직업 어때?','남은 영화에 시간을 더하면\n약속 문구가 완성돼요.','#inviteCopy','winner')
 await page.waitForSelector('#copied:not(:empty)')
 await cut(2.5,'대화방에 붙여서\n물어보세요','그런데 둘이 같은 영화를 지우면?','#replayPlan')
 await veto(third).click()
 await page.click('#handoff')
 await veto(third).click()
 assert.equal(await page.innerText('#winner'),first)
 await cut(4.6,'둘 다 같은 영화를\n지웠을 땐','남은 두 편 중 AI 답변에 이름이\n더 적게 나온 헤어질 결심을 골라요.',null,'tie')
 chapter='다음 날  ·  시연용 시계 변경'
 await page.clock.fastForward(24*60*60*1000)
 await page.goto(base)
 await cut(3.2,'가운데가 비었네?','다음 날 같은 기기에서 열면\n어제 맞힌 세 편이 문제가 돼요.',button('#encore',second),'encore')
 await cut(1.9,'기억났어요!','맞힌 영화로 다시 시작해요.','#encore a')
 await page.locator('.card h2').filter({hasText:second}).waitFor()
 await cut(1.6,'새 쪽지 한 장','이번엔 다른 힌트를 내 볼까요?')
 chapter='금지어 탐정'
 await page.goto(base+'/games.html')
 const detective=page.locator('#detective')
 const atTop=el=>el.scrollIntoView({block:'start',behavior:'instant'})
 await detective.evaluate(atTop)
 await cut(3.5,'그림, 카드, 상상력','셋 중 하나라도 쓴 AI 답변 44개.\n딕싯이 표시된 건 몇 개일까요?',button('#detective','7개'))
 await detective.evaluate(atTop)
 assert.match(await detective.innerText(),/7\s*\/\s*15/)
 await cut(4.5,'딕싯은 단 7개','조합을 바꾸니 7개는 그대로,\n다른 답변은 37개에서 8개로!','#detective .det-focus','detective')
 await page.locator('.card h2').filter({hasText:'딕싯'}).waitFor()
 chapter='짝꿍문구'
 await cut(3.4,'이번엔\n한 판 할까요?','구별 조합으로 바로 출제해요.\nnlnh-ai.github.io/genrank-pairs/')
 assert.deepEqual(errors,[])
 return studio
}

async function stickers(){
 const page=await browser.newPage({viewport:{width:1200,height:790},reducedMotion:'reduce'})
 await page.goto(base)
 await page.evaluate(()=>document.fonts.ready)
 const times=[]
 await mkdir('showcase',{recursive:true})
 async function frame(label,seconds){
   const input=await sharp(await page.screenshot()).resize(960,632).png().toBuffer()
   const caption=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="88"><rect width="1280" height="88" fill="#14333a"/><text x="640" y="55" fill="#ffdf55" text-anchor="middle" font-family="Malgun Gothic, Noto Sans CJK KR, sans-serif" font-weight="bold" font-size="31">'+label+'</text></svg>')
   await sharp({create:{width:1280,height:720,channels:3,background:'#fff8df'}})
    .composite([{input,top:0,left:160},{input:caption,top:632,left:0}]).png().toFile('showcase/f'+times.length+'.png')
   times.push(seconds*25)
 }
 await frame('가상 데이터로 즐기는 스티커 퍼즐',3)
 for(let i=0;i<6;i++){
   await page.locator('.card').nth(i).click()
   await frame('두 장을 골라 짝을 만들어요',1)
 }
 await page.click('#check')
 await frame('세 쌍 점수 비교하기',3)
 return {times,images:[]}
}
