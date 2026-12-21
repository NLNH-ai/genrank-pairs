import {score,solve,pick,bestExchange,lockPair} from '../src/game.mjs'
import {opening,exchange as swapCards,readChallenge} from '../src/rescue.mjs'
import {dailyLetter,recordVote,koreaDay} from '../src/letters.mjs'
const byId=id=>document.getElementById(id)
const {board,topic,week,round,id,date,traps}=JSON.parse(byId('data').textContent)
const cards=[...document.querySelectorAll('.card')]
const query=new URLSearchParams(location.search)
const target=Number(query.get('beat'))
const strongest=lockPair(board)
const shared=query.get('w')===week&&readChallenge(board,query.get('rescue'))
const mission=shared?opening(board,shared):traps?opening(board,strongest.pairs):null
let rescue=!!mission&&query.get('mode')!=='duo'
const intro=byId('intro').cloneNode(true)
const heading=byId('challenge').textContent
const initial=()=>({pairs:rescue?mission.pairs:[],first:null})
let state=initial(), result, comparing=false, audio
let duo=query.get('mode')==='duo', saved=[], player=0, swapped=false
let pinned=false
function modeTitle(){
 byId('rescue').hidden=!mission
 byId('rescue').setAttribute('aria-pressed',rescue)
 if(byId('finding')){
   byId('finding').hidden=!rescue&&!result
   if(result)byId('after').after(byId('finding'))
   else byId('insight').after(byId('finding'))
 }
 if(byId('sample'))byId('sample').hidden=!rescue||!!result
 if(!mission)return
 byId('challenge').textContent=rescue?(shared?'친구의 한 수 도전장':heading):'AI가 같이 말한 짝은?'
 if(rescue&&!shared)byId('intro').replaceChildren(...intro.cloneNode(true).childNodes)
 else byId('intro').textContent=rescue?'친구가 남긴 '+mission.start+'점 조합에서 두 장을 바꿔 '+mission.goal+'점을 만드세요.':'같은 AI 답변에 자주 나온 두 이름을 눌러 세 쌍을 완성하세요.'
}
const stampLinks=[...document.querySelectorAll('.stamps a')]
function updateStamps(mark=false){
 let done=0
 for(const [i,a] of stampLinks.entries()){
   const key=['pairs',week,id,i].join('-')
   let completed=mark&&round===i
   try{
     if(completed)localStorage.setItem(key,'1')
     completed=completed||localStorage.getItem(key)==='1'
   }catch{/* Private browsing may disable storage. */}
   if(completed)done++
   a.classList.toggle('done',completed)
   a.setAttribute('aria-label',(i+1)+'탄'+(completed?' 완료':''))
 }
 byId('collected').textContent=done===stampLinks.length?'모두 완성!':done+' / '+stampLinks.length+' 완료'
}
updateStamps()
const chips=['①','②','③']
function tone(end){
 if(!audio)return
 const note=audio.createOscillator(),gain=audio.createGain()
 note.type='sine'
 note.frequency.value=end
 note.connect(gain).connect(audio.destination)
 gain.gain.setValueAtTime(.08,audio.currentTime)
 gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.14)
 note.start()
 note.stop(audio.currentTime+.15)
}
function line(tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 return el
}
function renderLab(pairs,exchange){
 byId('lab').hidden=!result
 if(!result)return
 const name=i=>board.names[i]
 const [left,right]=strongest.pair
 const gap=result.best-strongest.ceiling
 byId('trapTitle').textContent=gap?'가장 센 짝을 고르면 '+gap+'점 손해!':'이 짝은 끝까지 지켜도 돼요'
 byId('trapText').textContent=name(left)+' + '+name(right)+' ('+strongest.value+'점)을 고정하면 최대 '+strongest.ceiling+'점. '+(gap?'두 이름을 따로 묶으면 최고 '+result.best+'점이에요.':'이대로 최고 점수에 도달할 수 있어요.')
 byId('pin').textContent=pinned?'원래 조합으로':'고정한 조합 보기'
 byId('pin').setAttribute('aria-pressed',pinned)
 byId('swap').hidden=!exchange
 byId('swap').setAttribute('aria-pressed',swapped)
 byId('swap').textContent=swapped?'원래 조합으로':'교환해 보기'
 byId('swapText').textContent=exchange?
   name(exchange.a)+' ↔ '+name(exchange.b)+' 교환 시 '+result.mine+'점에서 '+(result.mine+exchange.gain)+'점으로 올라요.':
   result.rank===1?'이미 최고의 짝이에요. 한 쌍도 바꿀 필요가 없어요.':'한 번의 교환으로는 점수가 오르지 않아요. 세 쌍을 모두 바꿔 보세요.'
 const list=byId('proofRows')
 list.replaceChildren()
 for(const [a,b] of pairs){
   const info=board.evidence?.[a]?.[b]
   const row=line('p','')
   for(const i of [a,b]){
     const slug=board.entities?.[i]?.slug
     if(i===b)row.append(' + ')
     if(!slug){row.append(name(i));continue}
     const link=line('a',name(i))
     link.href='https://www.genrank.com/ko-kr/e/'+encodeURIComponent(slug)
     link.target='_blank'
     link.rel='noopener'
     row.append(link)
   }
   const n=board.weights[a][b]
   const evidence=week==='practice'?'연습용 가상 수치':info?'질문 '+info.questions+'개 · 측정 채널 '+info.surfaces+'개':'공동 언급 집계'
   row.append(line('span',evidence+' · 함께 나온 답변 '+n+'건'))
   list.append(row)
 }
}
function renderDuel(){
 byId('solo').setAttribute('aria-pressed',!duo&&!rescue)
 byId('duo').setAttribute('aria-pressed',duo)
 byId('turn').textContent=!duo?'15가지 조합 중 1위에 도전!':result?'두 사람의 결과':saved.length?'두 번째 사람 차례':'첫 번째 사람 차례'
 byId('players').hidden=!duo||!result
 const next=document.querySelector('.actions a')
 const url=new URL(next.href)
 if(duo)url.searchParams.set('mode','duo')
 else url.searchParams.delete('mode')
 next.href=url.href
 byId('check').textContent=!duo?'점수 확인하기':saved.length?'승부 확인하기':'가리고 친구에게 넘기기'
 if(!duo||!result)return
 const [a,b]=saved.map(p=>score(board,p))
 byId('receiptTitle').textContent=a===b?'무승부!':(a>b?'첫 번째':'두 번째')+' 사람 승리!'
 for(const [i,n] of [a,b].entries()){
   const button=byId('p'+(i+1))
   button.textContent=(i+1)+'번 · '+n+'점'
   button.setAttribute('aria-pressed',player===i)
 }
 byId('status').textContent=pinned?'가장 센 짝 고정':comparing?'최고 조합':(player+1)+'번의 '+(swapped?'교환 실험':'조합 · 15가지 중 '+result.rank+'위')
}
function render(){
 modeTitle()
 const exchange=result&&bestExchange(board,state.pairs)
 const pairs=pinned?strongest.pairs:comparing?result.optimal:swapped?exchange.next:state.pairs
 const ready=pairs.length===3
 const challenge=query.get('w')===week&&query.has('beat')&&Number.isSafeInteger(target)&&target>=0&&target<=solve(board).best
 cards.forEach((card,i)=>{
  const k=pairs.findIndex(pair=>pair.includes(i))
  const pressed=state.first===i
  card.dataset.pair=k+1
  card.setAttribute('aria-pressed',pressed||k>=0)
  card.classList.toggle('picked',pressed)
  card.querySelector('small').textContent=k>=0?chips[k]:pressed?'✓':''
  card.setAttribute('aria-label',board.names[i]+(k>=0?' '+(k+1)+'번 짝':''))
  card.disabled=!!result
 })
 byId('hint').textContent=result?(comparing?'최고 점수 조합을 보고 있어요':swapped?'두 장을 맞바꾼 조합이에요':duo?(player+1)+'번이 고른 조합이에요':'내가 고른 조합이에요'):
 ready?'세 쌍 완성! 점수를 확인하세요.':state.first!==null?board.names[state.first]+'의 짝을 골라 주세요':
 ['첫 번째','두 번째','마지막'][pairs.length]+' 짝을 골라 주세요'
 byId('check').disabled=!ready
 byId('check').hidden=!!result||rescue
 byId('after').hidden=!result
 byId('reset').disabled=!pairs.length&&state.first===null
 byId('receiptTitle').textContent=comparing?'최고 조합 영수증':swapped?'교환 영수증':'내 짝꿍 영수증'
 byId('status').textContent=swapped?'교환으로 +'+exchange.gain+'점':comparing?'내 점수 '+result.mine+'점 → 최고 '+result.best+'점':result?
 (result.rank===1?'최고 조합을 찾았어요!':'내 조합은 15가지 중 '+result.rank+'위')+(challenge?' · 친구와 '+(result.mine===target?'동점':(result.mine>target?'대결 승리':'대결 패배')):''):
 challenge?'친구의 '+target+'점에 도전하세요':query.has('w')&&week!==query.get('w')?'측정 주가 바뀌어 새 문제를 열었어요.':pairs.length+' / 3쌍 선택'
 byId('pairs').replaceChildren()
 for(let i=0;i<3;i++){
  const pair=pairs[i]
  const li=line('li','')
  li.dataset.pair=pair?i+1:0
  li.append(line('b',chips[i]),line('span',pair?pair.map(j=>board.names[j]).join(' + '):'짝을 기다려요'),line('em',pair&&(result||rescue)?score(board,[pair])+'점':'—'))
  byId('pairs').append(li)
 }
 byId('total').replaceChildren(line('span',result?'합계':'공동 언급 1회당 1점'),line('b',result||rescue?score(board,pairs)+'점':'? 점'))
 byId('insight').hidden=!result
 if(result){
   const [a,b]=pairs.slice().sort((p,q)=>score(board,[q])-score(board,[p]))[0]
   byId('insight').textContent=board.weights[a][b]===0?'세 쌍 모두 함께 나온 적이 없어요. 짝을 바꿔 보세요.':board.names[a]+' · '+board.names[b]+' 두 이름이 '+(week==='practice'?'연습 데이터에서 ':'4주간 ')+board.weights[a][b]+'회 함께 나왔어요.'
 }
 byId('compare').textContent=comparing?'내 조합으로 돌아가기':'최고 조합 보기  +'+((result?.best-result?.mine)||0)+'점'
 byId('compare').hidden=result?.rank===1
 renderDuel()
 byId('invite').hidden=!result||(!exchange&&!rescue)
 byId('again').hidden=!rescue
 byId('invite').textContent=rescue?'이 문제로 친구에게 도전':'내 조합으로 뒤집기 출제'
 if(rescue){
   const {start,goal}=mission
   byId('turn').textContent=start+' → '+goal+'점'
   if(!comparing&&!pinned&&!swapped){
     const won=result?.mine===goal
     byId('receiptTitle').textContent=!result?'교환 전 영수증':won?'뒤집기 성공!':'다시 도전해 볼까요?'
     byId('status').textContent=result?start+' → '+result.mine+'점 · '+(won?'목표 달성!':'목표 '+goal+'점'):'두 장만 바꿔 +'+(goal-start)+'점에 도전!'
     byId('hint').textContent=result?(won?'성공! '+goal+'점 완성':result.mine+'점! 다시 골라 보세요'):state.first===null?'다른 색 두 장을 눌러 '+goal+'점 만들기':'다른 색 한 장을 더 눌러요'
   }
 }
 if(pinned){
   byId('hint').textContent='①번 짝을 고정한 최고 조합이에요'
   if(!duo)byId('receiptTitle').textContent='한 쌍 고정 영수증'
   byId('status').textContent='고정 시 '+strongest.ceiling+'점 · 전체 최고 '+result.best+'점'
 }
 if(pinned||swapped){
   byId('compare').hidden=false
   byId('compare').textContent='전체 최고 조합 보기'
 }
 renderLab(pairs,exchange)
}
cards.forEach((c,i)=>c.addEventListener('click',()=>{
 if(result)return
 if(rescue){
   const first=state.first
   if(first===null||first===i)state.first=first===null?i:null
   else{
     const pairs=swapCards(state.pairs,first,i)
     if(!pairs){byId('hint').textContent='같은 짝이에요. 다른 색을 골라요';return}
     state={first:null,pairs}
     result=solve(board,pairs)
     if(result.mine===mission.goal)updateStamps(true)
   }
   tone(result?740:490)
   render()
   if(result&&innerWidth<=760)document.querySelector('.receipt').scrollIntoView({block:'start'})
   return
 }
 state=pick(state,i)
 tone(380+state.pairs.length*140+(state.first===null?0:60))
 render()
 if(state.pairs.length===3&&innerWidth<=760)byId('check').scrollIntoView({block:'nearest'})
}))
function reset(clearPlayers=false){
 if(clearPlayers||result){saved=[];player=0}
 state=initial()
 result=null
 comparing=false
 swapped=pinned=false
 byId('proof').open=false
 byId('message').textContent=''
 byId('copy').hidden=true
 render()
 cards[0].focus({preventScroll:true})
}
byId('reset').onclick=()=>reset()
byId('again').onclick=()=>{
 reset()
 byId('challenge').scrollIntoView({block:'start'})
}
for(const mode of ['solo','duo','rescue']){
 byId(mode).onclick=()=>{
   if(duo===(mode==='duo')&&rescue===(mode==='rescue'))return
   rescue=mode==='rescue'
   duo=mode==='duo'
   reset(true)
 }
}
byId('pass').oncancel=e=>e.preventDefault()
byId('take').onclick=()=>{
 byId('pass').close()
 byId('challenge').scrollIntoView({block:'start'})
 cards[0].focus({preventScroll:true})
}
function showPlayer(i){
 player=i
 state={first:null,pairs:saved[i]}
 result=solve(board,state.pairs)
 pinned=swapped=comparing=false
 byId('message').textContent=''
 byId('copy').hidden=true
 render()
}
byId('p1').onclick=()=>showPlayer(0)
byId('p2').onclick=()=>showPlayer(1)
byId('check').onclick=()=>{
 if(result||state.pairs.length!==3)return
 if(duo){
   saved.push(state.pairs)
   if(saved.length===1){
     reset()
     byId('pass').showModal()
     return
   }
   showPlayer(1)
 }else result=solve(board,state.pairs)
 updateStamps(true)
 tone(740)
 render()
 document.querySelector('.receipt').scrollIntoView({block:'nearest'})
}
byId('compare').onclick=()=>{pinned=swapped=false;comparing=!comparing;render();tone(600)}
byId('pin').onclick=()=>{
 swapped=comparing=false
 pinned=!pinned
 render()
 tone(640)
 if(innerWidth<=760)document.querySelector('.album').scrollIntoView({block:'start'})
}
byId('swap').onclick=()=>{
 pinned=comparing=false
 swapped=!swapped
 render()
 tone(660)
 if(innerWidth<=760)document.querySelector('.album').scrollIntoView({block:'start'})
}
byId('save').onclick=async()=>{
 const image=document.createElement('canvas')
 image.width=1080;image.height=1350
 const ctx=image.getContext('2d')
 const text=(s,y,size,color='#163339')=>{
   ctx.fillStyle=color
   ctx.font='bold '+size+'px Pretendard, sans-serif'
   ctx.textAlign='center'
   ctx.fillText(s,540,y,885)
 }
 ctx.fillStyle='#00614f';ctx.fillRect(0,0,1080,1350)
 ctx.fillStyle='#fffdf5';ctx.fillRect(65,60,950,1230)
 text('짝꿍문구   /   '+topic+' '+(round+1)+'탄',190,46)
 text(result.mine+'점',386,155,'#00614f')
 text('15가지 조합 중 '+result.rank+'위',475,54,'#bc382b')
 text('내 기록을 깰 수 있을까?',594,55)
 board.names.forEach((name,i)=>{
   const x=112+(i%2)*442, y=655+Math.floor(i/2)*126
   ctx.fillStyle=['#ffe271','#ffab99','#a8ccff'][i%3];ctx.fillRect(x,y,415,101)
   ctx.fillStyle='#163339';ctx.font='bold 43px Pretendard, sans-serif';ctx.fillText(name,x+208,y+65,382)
 })
 text('두 이름이 같은 AI 답변에 나오면 1점',1100,39)
 text(week==='practice'?'연습용 가상 데이터':'출처: GenRank.com  ·  '+date,1195,34)
 const a=document.createElement('a')
 a.href=image.toDataURL('image/png');a.download='짝꿍문구-'+id+'-'+(round+1)+'.png';a.click()
}
byId('help').onclick=()=>byId('guide').showModal()
function dailyPost(){
 const key='jjakkung-post-v1'
 const day=koreaDay(Date.now())
 const mail=dailyLetter(board,day,strongest.pair)
 if(!mail){byId('daily').hidden=true;return}
 let record,local=true
 try{record=JSON.parse(localStorage.getItem(key))}catch{local=false}
 const refresh=()=>{
   const done=record?.day===day
   byId('daily').textContent=done?'✉ 오늘의 편지 · '+record.streak+'일 연속 참여':'✉ 오늘의 짝사랑 퀴즈 · 매일 한 통'
   byId('postDate').textContent=new Date(day*86400000).toISOString().slice(0,10)
   byId('choices').replaceChildren()
   byId('answer').replaceChildren()
   byId('history').textContent=!local?'저장할 수 없어 이번 화면에서만 보여 드려요.':record?'누적 '+record.played+'일 · 정답 '+record.wins+'회 · '+record.streak+'일 연속 참여':'첫 편지를 열어 연속 기록에 도전하세요.'
   if(done){
     byId('answer').append(line('strong',record.correct?'정답!':'아쉬워요. 두 비율을 비교해 보세요.'))
     byId('answer').append(line('p',record.explanation))
     return
   }
   mail.pair.forEach((i,k)=>{
     const vote=line('button',board.names[i])
     vote.onclick=()=>{
       if(day!==koreaDay(Date.now())){dailyPost();return}
       record=recordVote(record,day,k,mail.percent[k]>mail.percent[1-k])
       record.explanation=mail.pair.map((j,n)=>board.names[j]+' '+mail.both+'/'+mail.totals[n]+'건 ('+mail.percent[n]+'%)').join(' · ')+' — 공통 답변 수는 같아도 각 이름이 등장한 전체 답변 수가 달라요.'
       try{localStorage.setItem(key,JSON.stringify(record))}catch{local=false}
       refresh()
     }
     byId('choices').append(vote)
   })
 }
 refresh()
}
if(byId('daily')){
 dailyPost()
 byId('daily').onclick=()=>{dailyPost();byId('letter').showModal()}
 byId('seal').onclick=()=>byId('letter').close()
}
async function checkMeasurement(){
 const panel=byId('health'),retry=byId('retry')
 const show=message=>{
   panel.hidden=!message
   panel.querySelector('span').textContent=message?message+' · '+date+' 문제로 계속할 수 있어요.':''
 }
 retry.disabled=true
 const controller=new AbortController()
 const slow=setTimeout(()=>show('측정 정보 확인이 늦어져요'),1500)
 const timeout=setTimeout(()=>controller.abort(),6500)
 try{
   const response=await fetch('measurement.txt',{cache:'no-store',signal:controller.signal})
   if(!response.ok)throw Error()
   const info=await response.json()
   const reason={ok:'',empty:'GenRank 새 측정 결과가 없어요',slow:'GenRank 응답이 늦어 이전 판을 열었어요',failed:'GenRank 갱신에 실패했어요'}
   show(!info?.count||!info.week?'측정 정보가 비어 있어요':info.week!==week?'다른 주의 문제예요. 새로고침해 주세요':reason[info.status]??'측정 상태를 알 수 없어요')
 }catch{show('측정 정보를 불러오지 못했어요')}
 finally{clearTimeout(slow);clearTimeout(timeout);retry.disabled=false}
}
byId('retry').onclick=checkMeasurement
if(location.protocol!=='file:')checkMeasurement()
byId('close').onclick=()=>byId('guide').close()
byId('sound').onclick=async()=>{
 if(audio){await audio.close();audio=null}
 else if(window.AudioContext){audio=new AudioContext();tone(550)}
 byId('sound').textContent=audio?'소리 켬':'소리 끔'
 byId('sound').setAttribute('aria-pressed',!!audio)
}
byId('share').onclick=()=>sendChallenge(false)
byId('invite').onclick=()=>sendChallenge(true)
async function sendChallenge(invite){
 if(location.protocol==='file:'){
   byId('message').textContent='오프라인에서는 도전장 이미지를 저장해 보내세요.'
   return
 }
 const link=new URL(id+'-'+(round+1)+'.html',location.href)
 const puzzle=invite&&(rescue?mission:opening(board,state.pairs))
 link.search=new URLSearchParams(puzzle?{rescue:puzzle.pairs.flat().join(''),w:week}:{beat:result.mine,w:week})
 const text=puzzle?'짝꿍문구 · 두 장만 바꿔 '+puzzle.start+'점을 '+puzzle.goal+'점으로 만들 수 있을까?':'짝꿍문구 '+topic+' '+(round+1)+'탄에서 '+result.mine+'점! 내 기록을 넘을 수 있을까?'
 const local=['localhost','127.0.0.1'].includes(link.hostname)
 try{
   if(navigator.share&&!local)await navigator.share({title:'짝꿍문구',text,url:link.href})
   else {
     await navigator.clipboard.writeText(text+' '+link.href)
     byId('message').textContent=local?'이 PC에서만 열리는 연습 링크를 복사했어요.':'도전장을 복사했어요.'
   }
 }catch(error){
   if(error.name==='AbortError')return
   byId('copy').value=link.href
   byId('copy').hidden=false
   byId('copy').select()
   byId('message').textContent='선택된 주소를 복사해 주세요.'
 }
}
render()
