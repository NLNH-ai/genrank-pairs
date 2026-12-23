import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {once} from 'node:events'
import {mkdir,readFile} from 'node:fs/promises'
import {serve} from './serve.mjs'
import {createStudio,encode} from './demo-studio.mjs'
import {consensus} from '../src/consensus.mjs'

const practice=process.argv.includes('--practice')
const letters=process.argv.includes('--letters')
const theater=process.argv.includes('--theater')
const replay=process.argv.includes('--replay')
const dir=practice?'preview':process.argv.includes('--live')?'live':'dist'
const server=serve(dir,0)
await once(server,'listening')
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
const base='http://127.0.0.1:'+server.address().port
let recording
try{
 recording=await (practice?stickers():walkthrough())
}finally{
 await browser.close()
 server.close()
}
await encode(recording,process.argv.includes('--publish'),practice)

async function walkthrough(){
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,
   isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'Asia/Seoul',locale:'ko-KR'})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 if(letters||theater)await page.clock.install({time:new Date('2026-12-23T19:00:00+09:00')})
 const mode=letters?'letters':theater||replay?'matinee':'blind'
 const home=base+(letters?'/film-card-0.html':mode==='matinee'?'/theater.html':'/')
 await page.goto(home)
 const {week}=await (await page.request.get(base+'/measurement.txt')).json()
 const studio=await createStudio(browser,base,week,mode)
 // A cut is an unmodified mobile screen followed by the actual control activation.
 async function record(chapter,seconds,title,caption,action=null,name,reel){
   const control=typeof action==='string'?page.locator(action):action
   if(control)await control.waitFor({state:'visible'})
   await page.evaluate(()=>document.fonts.ready)
   if(control)await control.evaluate(el=>{
     el.scrollIntoView({block:'nearest',behavior:'instant'})
     const box=el.getBoundingClientRect()
     // Avoid pointing at a sticky footer that covers a scrolled control.
     if(!el.contains(document.elementFromPoint(box.x+box.width*.78,box.y+box.height*.6)))
       el.scrollIntoView({block:'center',behavior:'instant'})
   })
   const box=control&&await control.boundingBox()
   const point=box&&{x:box.x+box.width*.78,y:box.y+box.height*.6}
   if(point)assert.ok(point.x<=390&&point.y<=844&&point.x>=0&&point.y>=0,title)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),title)
   const shot=await page.screenshot({animations:'disabled',caret:'hide'})
   console.log((studio.times.reduce((a,b)=>a+b,0)/25).toFixed(2),title.replace('\n',' '))
   const measured=letters?week:JSON.parse(await page.textContent('#show')).week
   await studio.capture(shot,chapter,title,caption,seconds,{point,name,measured,reel})
   if(control)await control.click()
 }
 async function focus(selector,block='center'){
   const part=page.locator(selector)
   await part.waitFor({state:'visible'})
   await page.evaluate(()=>document.fonts.ready)
   await part.evaluate((el,block)=>el.scrollIntoView({block,behavior:'instant'}),block)
   return part.innerText()
 }
 if(letters)await movieNight(page,record,studio,home)
 else if(theater)await emptySeats(page,record,week)
 else if(replay)await familyReplay(page,record,week,focus)
 else await blindVote(page,record,week,focus)
 assert.deepEqual(errors,[])
 return studio
}

// The taps are illustrative. Verify the published answer sets independently
// before showing the strip alongside the phone, never inside the game.
async function blindVote(page,record,week,focus){
 const {level,prior,analysis,week:measured}=JSON.parse(await page.textContent('#show'))
 assert.equal(week,'2026-12-20','영화 추천 실측과 시연 자막의 주차를 확인하세요.')
 assert.equal(measured,week)
 const votes=[['극한직업','담보'],['국제시장','담보']]
 const result=consensus(level.items,votes,prior)
 const kinds=result.seats.map(s=>s.kind)
 assert.deepEqual(kinds,['miss','split','miss','split','together','together'])
 assert.ok(result.seats.every(s=>s.kind!=='miss'||s.names.length===0))
 assert.deepEqual(result.joint.map(t=>[t.name,t.rank,t.count]),[['담보',4,2]])
 assert.equal(result.top.length,3)
 assert.ok(result.top.every(t=>t.count===3&&t.votes<2))
 const last=result.history.find(row=>row.week==='2026-12-13')
 assert.equal(last?.reachable,3)
 assert.equal(last.together,1)
 assert.equal(level.items.length,8)
 assert.equal(analysis.pairs,210)
 assert.equal(analysis.hit,210)
 assert.equal(analysis.without[5],190)

 const film=name=>page.locator('#choices button[data-film="'+name+'"]')
 let chapter='휴대폰 한 대로 가족 투표'
 const cut=(...args)=>record(chapter,...args)
 await film(votes[0][0]).waitFor()
 await cut(4,'둘 다 고른 영화,\nAI도 골랐을까?','가족 영화를 추천한 답변 여섯 개.\n일단 순위를 가리고 투표해요.',null,'blind-start')
 await cut(2,'첫 사람은 극한직업','보고 싶은 영화를 고릅니다.',film(votes[0][0]))
 await cut(1.8,'담보도 좋아요','한 편 더 골라요.',film(votes[0][1]))
 await cut(2,'첫 표를 봉인해요','극한직업과 담보를 골랐어요.','#seal','blind-ballot')
 await cut(2.4,'다음 사람 차례','고른 제목을 가리고 폰을 건네요.','#pass','blind-pass')
 await cut(2,'이번엔 국제시장','첫 번째 사람과 다른 선택이에요.',film(votes[1][0]))
 await cut(1.8,'그리고 담보','두 번째 영화는 같네요.',film(votes[1][1]))
 await cut(2,'두 번째 표도 봉인','각자 두 편씩 골랐어요.','#seal')
 await cut(3.2,'둘의 취향을 담은\n답변은 몇 개일까?','추천 목록과 두 표를 겹쳐 볼게요.','#reveal')

 chapter='AI 답변 여섯 개 열어 보기'
 await focus('#result','start')
 await cut(4.4,'여섯 중 네 개','각자 고른 영화가 한 편씩은\n들어 있는 답변이 네 개예요.',null,'blind-result',{kinds})
 await cut(3.4,'그럼 같이 볼 수도\n있을까요?','2번 답변부터 열어 봐요.','#answer2',null,{kinds})
 const split=await focus('#explain')
 assert.match(split,/극한직업/)
 assert.match(split,/국제시장/)
 await cut(4.8,'2번은 각자 한 편','극한직업은 첫 사람만, 국제시장은\n둘째만 골랐어요. 5번은 어떨까요?','#answer5','blind-split',{kinds,active:2})
 assert.match(await focus('#explain'),/담보/)
 await cut(5.2,'5번과 6번뿐','두 사람이 함께 고른 담보가 나온 건\n네 답변 중 딱 두 개예요.',null,'blind-together',{kinds,active:5})

 chapter='가족 표와 추천 순위'
 await cut(4.6,'공동 1위 세 편엔\n담보가 없어요','세 번씩 나온 영화 중엔 둘 다\n고른 작품이 없어요. 담보는 두 번\n나와서 공동 4위예요.','#comparison')
 await focus('#historyTable')
 await cut(4.4,'지난주엔 딱 한 번','지난주 답변도 같은 표로 볼게요.\n둘의 취향을 담은 세 답변 중\n담보가 있는 건 하나예요.',null,'blind-history')

 chapter='실제 답변으로 모든 조합 실험'
 await cut(3.8,'공통작이 하나도\n없다면?','여덟 편 중 두 편씩, 겹치지 않게\n고른 모든 경우를 계산해요.','#proof summary')
 await focus('#proof','start')
 const exclude=page.locator('#exclude button')
 assert.equal(await exclude.count(),6)
 await cut(4.8,'210쌍 전부!','각자 원하는 영화가 한 답변에\n함께 나왔어요. 둘 다 고른 영화는\n한 편도 없는데 말이죠.',exclude.last(),'blind-audit')
 assert.match((await focus('#counter')).replace(/\s/g,''),/190\/210/)
 await cut(4.2,'6번을 빼면 190쌍','답변 하나로 20쌍이 달라져요.\n이 숫자는 여덟 편으로 만든\n투표 조합의 수예요.',null,'blind-without')
 await cut(2.4,'후보가 더 많다면?','한 번만 나온 영화도 넣어 봐요.','#broaden')
 assert.equal(analysis.full.hit,88292)
 assert.match(await focus('#boundary'),/71\.9%/)
 await cut(5.6,'100%에서 71.9%로','답변 여섯 개는 그대로예요.\n후보를 33편으로 늘리자 두 사람의\n취향이 같이 나오는 비율이 줄었어요.',null,'blind-pool')

 chapter='한 편만 같이'
 await cut(3.6,'우리 집 1위는 담보','두 표를 받은 한 편을\n가족 기록에 남겨요.','#chooseMovie')
 const receipt=await focus('#receipt')
 assert.match(receipt,/담보/)
 assert.doesNotMatch(receipt,/저장하지 못|저장 실패/)
 const download=page.waitForEvent('download',{timeout:30000})
 await cut(4,'토요일 저녁 7시 반','영화 제목과 약속 시간이 담긴\n달력 파일을 받아요.','#calendar','blind-saved')
 const file=await download
 assert.match(file.suggestedFilename(),/\.ics$/i)
 const calendar=await readFile(await file.path(),'utf8')
 assert.match(calendar,/SUMMARY:.*담보/)
 assert.match(calendar,/DTSTART:\d{8}T103000Z/)
 await cut(3.2,'다음 주엔 어떨까?','이 브라우저에 남긴 한 편을\n가족 기록에서 다시 열어요.','#records')
 await page.waitForURL(url=>url.pathname==='/theater.html'&&url.hash==='#familyShelf')
 await page.reload()
 assert.match(await focus('#familyShelf'),/담보/)
 await cut(4.4,'다시 열어도 담보','다음 주 추천과 비교할 수 있어요.\nnlnh-ai.github.io/genrank-pairs/')
}

// Revisit by opening the published archive, never by changing the visitor's
// clock, injecting storage, or standing in for an unreleased weekly feed.
async function familyReplay(page,record,week,focus){
 assert.equal(week,'2026-12-20','실측 시연의 날짜와 자막을 갱신하세요.')
 const film=name=>page.locator('#bill button[data-name="'+name+'"]')
 const vote=name=>page.locator('#voteChoices').getByRole('button',{name,exact:true})
 const text=async id=>(await page.innerText(id)).replace(/\s/g,'')
 const seats=async count=>assert.equal(await text('#filled'),count+'/6')
 const previous=['수상한 그녀','극한직업','국제시장']
 const watched=page.locator('#watched[aria-pressed=true]')
 let chapter='두 주의 실측 자료 다시 보기'
 const cut=(...args)=>record(chapter,...args)
 async function selected(expected){
   const names=await page.locator('#bill button[aria-pressed=true]').evaluateAll(list=>list.map(el=>el.dataset.name))
   assert.deepEqual(names.sort(),[...expected].sort())
 }
 async function showSaved(name){
   await page.waitForSelector('#savedChoice')
   assert.equal(await text('#voteWinner'),name)
   assert.match(await text('#savedChoice'),/기록|저장/)
   assert.doesNotMatch(await text('#savedChoice'),/못했|차단|실패/)
 }
 async function shelf(name){
   await page.locator('#showtime').waitFor({state:'hidden'})
   await page.waitForURL(url=>url.pathname==='/theater.html')
   await page.locator('#familyShelf').filter({hasText:name}).waitFor()
   await focus('#familyShelf')
 }
 async function comparePick(){
   await shelf('극한직업')
   await page.locator('#changeAfter').filter({hasText:/3\s*\/\s*6/}).waitFor()
   assert.match(await text('#changeBefore'),/4\/6/)
   await focus('#familyShelf')
 }

 await page.waitForSelector('#openPrevious')
 await cut(3.8,'지난주엔 만석.\n이번 주엔?','같은 질문에 대한 두 주의 AI 답변을\nGenRank.com API로 비교해요.',null,'family-home')
 await cut(3,'지난주판을 열어요','12월 13일 주에 실제로 수집된\nAI 답변 여섯 개를 불러옵니다.','#openPrevious')
 await page.waitForURL(url=>url.pathname==='/previous-family.html')
 assert.equal(JSON.parse(await page.textContent('#show')).week,'2026-12-13')
 chapter='12월 13일 주 실측'
 await cut(3.6,'의자 하나가\nAI 답변 하나','제목이 나온 자리에 불이 켜져요.\n가장 자주 나온 세 편을 골라요.','#top')
 await selected(previous)
 await seats(6)
 await focus('.game','start')
 await cut(4,'네 번씩 나온\n세 편으로 만석','수상한 그녀, 극한직업, 국제시장.\n여섯 답변이 모두 켜졌어요.','#vote','family-previous')

 chapter='가족 투표 시연'
 await cut(2.8,'첫 표는 극한직업','휴대폰 한 대로 돌아가며 골라요.',vote('극한직업'),'family-vote')
 await cut(2,'선택은 가리고','옆 사람에게 폰을 넘겨요.','#passVote')
 await cut(2,'둘째도 극한직업','이제 두 사람이 다 골랐어요.',vote('극한직업'))
 await cut(1.6,'표를 열어 볼까요?','이 두 표는 시연을 위한 선택이에요.','#closeVote')
 await showSaved('극한직업')
 await cut(3.8,'극한직업 두 표!','후보와 결과는 이 기기에 남고\n각자 던진 표는 남지 않아요.','#returnToHall','family-saved')

 chapter='12월 20일 주 실측'
 await comparePick()
 await cut(4.4,'극한직업이\n4번에서 3번으로','매주 여섯 답변에서 이 제목이\n몇 번 나왔는지 비교할 수 있어요.',null,'family-change')
 await page.reload()
 await comparePick()
 await cut(3.4,'다시 열어도\n기억해요','저장한 세 편을 이번 주 좌석에\n그대로 올려 볼게요.','#restoreCast')
 await selected(previous)
 await seats(3)
 assert.deepEqual(await page.locator('.chairs .seat.on').evaluateAll(list=>list.map(el=>el.id)),['seat2','seat4','seat6'])
 await focus('.game','start')
 await cut(4.4,'같은 세 편인데\n절반이 비었어요','세 제목이 이번 주에는\n2, 4, 6번 답변에만 몰렸어요.',null,'family-restore')

 chapter='우리 집 후보 바꾸기'
 await cut(2.4,'국제시장을 빼고','극한직업과 같은 세 자리예요.',film('국제시장'))
 await cut(2.4,'한 편 교체','마당을 나온 암탉을 넣어 봐요.',film('마당을 나온 암탉'))
 await seats(5)
 await cut(2.8,'두 자리가 더\n켜졌어요','수상한 그녀를 빼고\n마지막 한 자리를 찾아요.',film('수상한 그녀'),'family-five')
 await seats(5)
 await cut(2.4,'5번을 누르면?','이 자리를 채울 후보가 보여요.','#seat5')
 assert.match(await film('담보').getAttribute('class'),/\bmatch\b/)
 await cut(2.6,'담보를 찾았어요','두 번 나온 이 영화가\n마지막 빈자리를 채울까요?',film('담보'))
 await seats(6)
 await selected(['극한직업','마당을 나온 암탉','담보'])
 await focus('.game','start')
 await cut(3.4,'다시 만석!','극한직업은 그대로 두고\n두 편만 바꿨어요.','#vote','family-six')

 chapter='이번 주 가족 투표 시연'
 await cut(2.4,'이번엔 담보에\n한 표','새로 찾은 영화에 투표해요.',vote('담보'))
 await page.click('#passVote')
 await cut(2,'한 표 더!','두 번째 사람도 담보를 골라요.',vote('담보'))
 await page.click('#closeVote')
 await showSaved('담보')
 await cut(3.4,'이번 주엔 담보','가족 기록에서 다음 주에\n비교할 제목을 확인해요.','#returnToHall','family-winner')

 chapter='다음 측정 기다리기'
 await shelf('담보')
 assert.match(await text('#waiting'),/12\/27/)
 await cut(4,'12월 27일 주는\n아직 대기 중','다음 주 답변이 공개되면\n담보가 나온 횟수를 비교해요.',null,'family-waiting')
 if(await page.isVisible('#remind')){
   const downloading=page.waitForEvent('download')
   await cut(3.6,'다음 수요일에\n다시 만나요','가족 기록으로 돌아오는 주소가\n담긴 일정 파일을 받아요.','#remind')
   const ics=await readFile(await (await downloading).path(),'utf8')
   assert.match(ics,/DTSTART:20261230T103000Z/)
   assert.match(ics,/theater\.html#familyShelf/)
 }
 await cut(2.8,'본 영화 표시','시연용으로 관람 표시를 남겨요.','#watched')
 await watched.waitFor()
 await page.reload()
 await shelf('담보')
 await watched.waitFor()
 await cut(3.2,'다시 와도\n표시가 남아요','이 기기에 남은 지난 선택도\n함께 볼까요?','#historyToggle','family-watched')
 await focus('#familyShelf')
 assert.match(await text('#familyShelf'),/극한직업/)
 await cut(4.4,'지난주 극한직업,\n이번 주 담보','다음 주엔 이 기록부터 시작해요.\nnlnh-ai.github.io/genrank-pairs/',null,'family-history')
}

// These captions describe a particular published week. Stop on a new measurement
// rather than attach this week's conclusions to next week's puzzle.
async function emptySeats(page,record,week){
 assert.equal(week,'2026-12-20','이번 주 좌석과 자막을 다시 확인하세요.')
 const film=name=>page.locator('#bill button[data-name="'+name+'"]')
 const vote=(name,group='#voteChoices')=>page.locator(group).getByRole('button',{name,exact:true})
 const seats=async count=>assert.equal((await page.innerText('#filled')).replace(/\s/g,''),count+'/6')
 const top=()=>page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 let chapter='가족 영화 세 편'
 const cut=(...args)=>record(chapter,...args)
 async function openDrawer(id,toggle){
   await page.click(toggle)
   const drawer=page.locator(id)
   await drawer.waitFor({state:'visible'})
   await page.evaluate(()=>document.fonts.ready)
   await drawer.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
   return drawer
 }
 async function closeDrawer(toggle){
   await page.click(toggle)
   await top()
 }

 await film('극한직업').waitFor()
 await seats(0)
 await cut(3.8,'3 + 3 + 3 = 5?','가족 영화를 물었더니 답변이 여섯 개.\n한 자리마다 AI 답변 하나예요.',film('극한직업'),'seats')
 await seats(3)
 await cut(3,'극한직업으로\n세 자리','제목이 나온 답변에 불이 들어와요.\n국제시장도 세 번 나왔네요.',film('국제시장'))
 await seats(3)
 await cut(3.4,'어라, 그대로네?','두 영화가 나온 세 답변이 똑같아요.\n마당을 나온 암탉도 골라 볼게요.',film('마당을 나온 암탉'))
 await seats(5)
 await cut(3.4,'세 편이 아홉 번,\n자리는 다섯 칸','가장 자주 나온 영화만 고르니\n한 자리가 비어요.',null,'seats-five')
 const past=await openDrawer('#past','#pastToggle')
 assert.match((await past.innerText()).replace(/\s/g,''),/6\/6/)
 await cut(3.6,'2주 전엔 만석!','같은 세 편이 12월 6일 주엔 여섯 칸,\n13일 주엔 다섯 칸을 채웠어요.',null,'seats-past-five')
 await closeDrawer('#pastToggle')

 chapter='한 편만 교체'
 await cut(2.2,'겹친 한 편을 빼고','국제시장을 다시 눌러요.',film('국제시장'))
 await seats(5)
 await cut(2,'빈자리를 누르면?','이 답변에 나온 영화를 찾아요.','#seat5')
 assert.match(await film('담보').getAttribute('class'),/\bmatch\b/)
 await cut(2.4,'두 번 나온\n담보를 넣으면?','남은 한 자리를 채울 수 있을까요?',film('담보'))
 await seats(6)
 await cut(3,'여섯 자리 만석!','답변마다 세 제목 중\n적어도 하나씩은 나왔어요.',null,'seats-six')
 await page.click('#reset')
 await top()

 chapter='겹치지 않게 여섯 칸'
 await seats(0)
 await cut(2.4,'겹침 없이도\n될까요?','이번엔 두 번씩 나온 영화로만\n세 편을 골라 볼게요.',film('완득이'))
 await seats(2)
 await cut(1.8,'완득이로 두 칸','기적을 더해 볼게요.',film('기적'))
 await seats(4)
 await cut(1.8,'기적으로 네 칸','마지막 두 자리는 담보!',film('담보'))
 await seats(6)
 await cut(3.4,'2 + 2 + 2 = 6','여섯 답변에 세 영화가\n하나씩만 들어 있어요.',null,'seats-perfect')
 await openDrawer('#past','#pastToggle')
 assert.match((await past.innerText()).replace(/\s/g,''),/2\/6.*2\/6/)
 await cut(4,'지난주엔\n겨우 두 칸','이번 주엔 완벽했던 세 편이\n지난 두 주엔 두 자리씩만 채웠어요.',null,'seats-past')
 await closeDrawer('#pastToggle')

 chapter='세 편씩 전부 비교'
 const facts=await openDrawer('#facts','#proofToggle')
 assert.match(await facts.innerText(),/5,?456/)
 await cut(4.2,'담보는 꼭\n필요할까요?','두 번 이상 나온 8편을 조합하면\n56가지. 만석이 된 세 조합에는\n모두 담보가 있어요.',null,'seats-evidence')
 await facts.evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}))
 await cut(4.8,'한 번 나온 영화도\n넣어 봤어요','33편으로 넓히면 5,456가지 중\n19가지가 만석. 그중 담보가 든 건\n여전히 세 조합뿐이에요.')
 await closeDrawer('#proofToggle')
 await cut(4,'딱 한 조합','5,456가지 중 겹침 없이 꽉 찬 건\n완득이, 기적, 담보뿐이에요.','#marathon')
 chapter='3주 도전'
 const checkTotal=async n=>assert.equal(await page.innerText('#filled'),n+'/18')
 await checkTotal(10)
 await cut(3.2,'3주를 더하면?','같은 세 편인데 6 + 2 + 2 = 10점.\n이번 주 상위 세 편은 어떨까요?','#top','seats-ten')
 await checkTotal(16)
 await cut(2.4,'5 + 5 + 6 = 16','국제시장을 다시 빼고',film('국제시장'))
 await cut(1.6,'한 편 교체','담보를 넣어 볼게요.',film('담보'))
 await checkTotal(17)
 await cut(3.8,'56개 중 단독 최고','마당을 나온 암탉, 극한직업, 담보.\n이번엔 겹쳐도 17점으로 1등이에요.','#marathon','seats-best')
 await page.click('#reset')
 for(const name of ['완득이','기적','담보'])await film(name).click()
 await seats(6)
 await cut(2.4,'우리 가족의 선택은?','겹치지 않던 세 편으로 투표해 봐요.','#vote')

 chapter='폰 한 대로 가족 투표'
 await page.waitForSelector('#showtime')
 await cut(2.8,'셋 중에 뭐 볼까?','첫 번째 표는 완득이!',vote('완득이'),'seats-ballot')
 await cut(2.2,'선택은 가리고','옆 사람에게 폰을 건네요.','#passVote')
 await cut(2,'두 번째 표는?','기적을 골랐어요.',vote('기적'))
 await cut(1.8,'두 사람의 선택','이제 결과를 볼까요?','#closeVote')
 await cut(2.8,'한 표씩 동점!','둘이 상의해서 기적으로 정해요.',vote('기적','#tieChoices'))
 assert.equal(await page.innerText('#voteWinner'),'기적')
 await page.fill('#showWhen','2026-12-26T19:30')
 await page.locator('#showWhen').blur()
 const downloading=page.waitForEvent('download',{timeout:30000})
 await cut(3.6,'토요일 저녁,\n기적 어때?','한국 시간으로 저녁 7시 30분.\n일정 파일을 받아요.','#saveCalendar','seats-winner')
 const file=await downloading
 assert.match(file.suggestedFilename(),/\.ics$/i)
 const calendar=await readFile(await file.path(),'utf8')
 assert.match(calendar,/DTSTART:20261226T103000Z/)
 assert.match(calendar,/SUMMARY:.*기적/)
 await cut(2.8,'일정 파일 저장!','받은 파일을 캘린더에서 열거나\n약속 문구를 복사해 나눠요.','#showtimeClose')

 chapter='다음 상영관'
 await page.goto(base+'/horror.html')
 await seats(0)
 await cut(2.4,'공포 영화는\n딱 두 편','곡성부터 고르면 어떻게 될까요?',film('곡성'))
 await seats(5)
 await cut(3.8,'마지막 한 자리,\n뭘로 채울까요?','나머지 한 편은 직접 골라 보세요.\nnlnh-ai.github.io/genrank-pairs/',null,'seats-horror')
}

async function movieNight(page,record,studio,home){
 const button=(group,name)=>page.locator(group).getByRole('button',{name,exact:true})
 const sample=word=>button('#edits',word)
 const veto=title=>page.locator('#veto button').filter({hasText:title})
 const first='헤어질 결심',second='극한직업',third='살인의 추억'
 let chapter='한 대로 둘이서'
 const cut=(...args)=>record(chapter,...args)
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
 await page.goto(home)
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
