import {chromium} from 'playwright'
import sharp from 'sharp'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {serve} from './serve.mjs'

const practice=process.argv.includes('--practice')
const dir=practice?'preview':process.argv.includes('--live')?'live':'dist'
const server=serve(dir,0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const base='http://127.0.0.1:'+server.address().port
const frames=[]
await mkdir('showcase',{recursive:true})
try {
 const page=await browser.newPage({viewport:{width:1200,height:790},reducedMotion:'reduce'})
 if(!practice)await page.clock.install({time:new Date('2026-12-22T12:00:00+09:00')})
 await page.goto(base)
 await page.evaluate(()=>document.fonts.ready)
 async function frame(label,seconds,focus=null,mobile=[]){
   const index=frames.length
   const shot=mobile.length?await sharp({create:{width:1260,height:844,channels:3,background:'#005644'}})
     .composite(mobile.map((input,i)=>({input,left:20+i*415,top:0}))).png().toBuffer():await page.screenshot()
   const {width,height}=await sharp(shot).metadata()
   const scale=Math.min(1280/width,632/height)
   const left=Math.round((1280-width*scale)/2)
   const img=await sharp(shot).resize(Math.round(width*scale),Math.round(height*scale)).png().toBuffer()
   const box=focus?await focus.boundingBox():null
   const x=box?left+(box.x+box.width*.8)*scale:0,y=box?(box.y+box.height*.7)*scale:0
   const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
   ${box?`<circle cx="${x}" cy="${y}" r="17" fill="#ff6546" opacity=".8" stroke="white" stroke-width="4"/>`:''}
   <rect y="632" width="1280" height="88" fill="#14333a"/>
   <g font-family="Malgun Gothic, Noto Sans CJK KR, sans-serif" font-weight="bold" text-anchor="middle">
   <text x="640" y="687" fill="#ffdf55" font-size="31">${label}</text>
   </g></svg>`)
   await sharp({create:{width:1280,height:720,channels:3,background:'#fff8df'}})
    .composite([{input:img,top:0,left},{input:overlay}]).png().toFile('showcase/f'+index+'.png')
   frames.push(seconds)
 }
 if(practice){
   await frame('가상 데이터로 즐기는 스티커 퍼즐',3)
   for(let i=0;i<6;i++){
     await page.locator('.card').nth(i).click()
     await frame('두 장을 골라 짝을 만들어요',1)
   }
   await page.click('#check')
   await frame('세 쌍 점수 비교하기',3)
 }else{
   await page.setViewportSize({width:390,height:844})
   const mobileShot=async()=>{
     await page.evaluate(()=>document.fonts.ready)
     return page.screenshot()
   }
   const first=await mobileShot()
   const deck=JSON.parse(await page.textContent('#deck'))
   const pick=word=>page.locator('#edits').getByRole('button',{name:word,exact:true}).click()
   await pick('경찰')
   const police=await mobileShot()
   await pick('형사')
   await frame('단톡방에 던진 한 줄. ‘경찰’이면 곡성, ‘형사’면 극한직업이 따라와요',5,null,[first,police,await mobileShot()])
   await page.fill('#hint','박찬욱의 바닷가 이야기')
   const blocked=await mobileShot()
   await page.fill('#hint','바닷가의 안개 속에서 형사가 찾는 여자')
   await page.click('#write .start')
   const sealed=await mobileShot()
   await frame('AI 답변 10개가 다 걸린 금지어를 피해 친구에게 한 줄을 보내요',4,null,[first,blocked,sealed])
   await page.click('#previewHint')
   const blind=await mobileShot()
   await page.fill('#answer',deck.cards[0].name)
   await page.click('#guess .ink')
   await frame('친구가 맞히면 내 힌트 속 한 단어가 다음 금지어가 돼요',3.8,null,[sealed,blind,await mobileShot()])
   await page.click('#continue')
   const received=await mobileShot()
   await page.fill('#hint','형사가 닭을 튀기는 이야기')
   const blockedReply=await mobileShot()
   await page.fill('#hint','닭을 튀기며 범인을 기다리는 사람들')
   await page.click('#write .start')
   await frame('극한직업 답변 11개 중 3개에 나온 ‘형사’도 피해 답장해요',4.3,null,[received,blockedReply,await mobileShot()])
   await page.click('#previewHint')
   await page.fill('#answer','극한직업')
   await page.click('#guess .ink')
   const second=await mobileShot()
   await page.click('#continue')
   await page.fill('#hint','비 오는 밤의 사건을 쫓던 두 남자')
   await page.click('#write .start')
   await page.click('#previewHint')
   await page.fill('#answer','살인의 추억')
   await page.click('#guess .ink')
   await page.locator('#souvenir').scrollIntoViewIfNeeded()
   const ticket=page.waitForEvent('download')
   await page.click('#souvenir')
   const poster=await sharp(await (await ticket).path()).resize(390,844,{fit:'contain',background:'#005644'}).png().toBuffer()
   await frame('형사에서 범인으로. 세 번 맞히면 우리가 이은 영화가 한 장의 기념표로 남아요',4.5,null,[second,await mobileShot(),poster])
   await page.goto(base)
   await page.click('#mail')
   const inbox=await mobileShot()
   await page.getByRole('button',{name:'극한직업',exact:true}).click()
   const solvedMail=await mobileShot()
   await page.click('#continue')
   await frame('혼자 왔다면 봉투부터 열어 보세요. 매일 한 문제가 도착해요',3.6,null,[inbox,solvedMail,await mobileShot()])
   await page.goto(base)
   await page.click('#todayButton')
   const tasks=await mobileShot()
   await page.click('#filmTask')
   await page.fill('#hint','지난 여름 다시 보게 된 이야기')
   await page.click('#write .start')
   await page.click('#nextStep')
   const half=await mobileShot()
   await page.click('#playTask')
   await page.fill('#hint','온 가족이 함께 모여 즐겨요')
   await page.click('#write .start')
   await page.click('#nextStep')
   await frame('오늘의 영화와 보드게임을 봉인하면 우표 한 장이 생겨요',4.2,null,[tasks,half,await mobileShot()])
   await page.clock.fastForward(86400000)
   await page.goto(base)
   const encore=await mobileShot()
   await page.locator('#encore').getByRole('button',{name:'극한직업',exact:true}).click()
   const reunion=await mobileShot()
   await page.click('#encore a')
   await frame('다음 날, 어제의 영화표에서 한 편이 사라져요. 맞힌 제목으로 새 쪽지를 써요',4.7,null,[encore,reunion,await mobileShot()])
   await page.goto(base+'/games.html')
   const detective=page.locator('#detective')
   const atTop=el=>el.scrollIntoView({block:'start'})
   await detective.evaluate(atTop)
   const challenge=await mobileShot()
   await detective.getByRole('button',{name:'7개',exact:true}).click()
   await detective.evaluate(atTop)
   const solvedCase=await mobileShot()
   await page.goto(base+'/question-baby-boardgames-best-memory-games.html')
   await frame('딕싯 금지어에 걸린 답변 44개. 정작 딕싯이 이름 목록에 있는 건 7개뿐',5,null,[challenge,solvedCase,await mobileShot()])
   const example=await mobileShot()
   await page.click('.slip a')
   const compact=await mobileShot()
   await page.fill('#hint','토큰을 모아 귀족을 만나는 놀이')
   await frame('스플렌더 표시 없이 걸린 답변 6개를 0개로. 그 조합으로 바로 출제해요',4.8,null,[example,compact,await mobileShot()])
   await page.goto(base)
   await page.click('.jump')
   const analysis=await mobileShot()
   await page.click('#finding a')
   await page.evaluate(()=>scrollTo(0,0))
   const focusShot=await mobileShot()
   await page.locator('.compare').evaluate(e=>e.scrollIntoView())
   await frame('질문을 빼고 다시 고르니 9 대 1! 국제시장은 구별 조합으로 4개까지',4.8,null,[analysis,await mobileShot(),focusShot])
   await page.goto(base+'/eraser.html')
   const puzzle=await mobileShot()
   await page.click('[data-pick="0"]')
   const solved=await mobileShot()
   await page.getByRole('button',{name:'카드',exact:true}).click()
   await frame('보너스 게임 · 할리갈리 답변에 과일이 등장한 건 어느 질문일까요?',4.6,null,[puzzle,solved,await mobileShot()])
   await page.setViewportSize({width:1200,height:790})
   await page.goto(base)
   await page.locator('.explore').evaluate(e=>e.scrollIntoView({block:'start'}))
   await page.click('#tokens button:last-child')
   await frame('단어를 하나 빼면 몇 개의 AI 답변이 통과할까요?',2.4)
   await page.click('#tokens button:last-child')
   await page.fill('#sentence','안개가 자욱한 바닷가를 떠올려 봐요')
   await page.click('#practice button')
   await frame('금지어를 피한 설명을 직접 연습해요',1.9)
   await page.click('#begin')
   await frame('휴대폰 한 대로 두 팀이 번갈아 대결해요',2.4)
   for(let team=0;team<2;team++){
     await page.click('#round .start')
     while(await page.isVisible('.judge')){
       const skip=team===0&&await page.innerText('.heading').then(x=>x.includes('1 /'))
       await frame(skip?'모르겠다면 넘기기':'친구가 맞히면 1점',.68,page.locator(skip?'.judge button:first-child':'.judge button:last-child'))
       await page.click(skip?'.judge button:first-child':'.judge button:last-child')
     }
     if(!team)await frame('정답을 가리고 다음 팀에게 건네요',2)
   }
   await frame('놓친 카드부터 다시 한 판!',3.1)
   await page.goto(base+'/games.html')
   await page.emulateMedia({media:'print'})
   await page.evaluate(()=>document.fonts.ready)
   await frame('A4로 인쇄하고 잘라서 모임에서 쓰세요 · 출처: GenRank.com',2.4)
 }
}finally{
 await browser.close()
 server.close()
}
const t=frames.reduce((a,b)=>a+b,0)
await writeFile('showcase/frames.txt',frames.map((n,i)=>"file 'f"+i+".png'\nduration "+n).join('\n')+"\nfile 'f"+(frames.length-1)+".png'\n")
const run=spawnSync('ffmpeg',['-loglevel','error','-y','-f','concat','-i','showcase/frames.txt',
 '-an','-vf','fps=25,format=yuv420p',
 '-c:v','libx264','-crf','16','-movflags','+faststart',
 practice?'showcase/practice.mp4':'showcase/demo.mp4'],{stdio:'inherit'})
if(run.status!==0)throw Error('ffmpeg 인코딩 실패')
console.log('영상 생성 완료',t,'초')
