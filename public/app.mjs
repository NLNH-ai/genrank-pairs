import {score,solve,pick} from '../src/game.mjs'
const byId=id=>document.getElementById(id)
const {board,topic,week,round,id}=JSON.parse(byId('data').textContent)
const cards=[...document.querySelectorAll('.card')]
const query=new URLSearchParams(location.search)
const target=Number(query.get('beat'))
const initial=()=>({pairs:[],first:null})
let state=initial(), result, comparing=false, audio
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
function render(){
 const pairs=comparing?result.optimal:state.pairs
 const ready=pairs.length===3
 const challenge=query.get('w')===week&&target>0&&target<=solve(board).best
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
 byId('hint').textContent=result?(comparing?'최고 점수 조합을 보고 있어요':'내가 고른 조합이에요'):
 ready?'세 쌍 완성! 점수를 확인하세요.':state.first!==null?board.names[state.first]+'의 짝을 골라 주세요':
 ['첫 번째','두 번째','마지막'][pairs.length]+' 짝을 골라 주세요'
 byId('check').disabled=!ready
 byId('check').hidden=!!result
 byId('after').hidden=!result
 byId('reset').disabled=!pairs.length&&state.first===null
 byId('receiptTitle').textContent=comparing?'최고 조합 영수증':'내 짝꿍 영수증'
 byId('status').textContent=comparing?'내 점수 '+result.mine+'점 → 최고 '+result.best+'점':result?
 (result.rank===1?'최고 조합을 찾았어요!':'내 조합은 15가지 중 '+result.rank+'위')+(challenge?' · 친구와 '+(result.mine===target?'동점':(result.mine>target?'대결 승리':'대결 패배')):''):
 challenge?'친구의 '+target+'점에 도전하세요':query.has('w')&&week!==query.get('w')?'측정 주가 바뀌어 새 문제를 열었어요.':pairs.length+' / 3쌍 선택'
 byId('pairs').replaceChildren()
 for(let i=0;i<3;i++){
  const pair=pairs[i]
  const li=line('li','')
  li.dataset.pair=pair?i+1:0
  li.append(line('b',chips[i]),line('span',pair?pair.map(j=>board.names[j]).join(' + '):'짝을 기다려요'),line('em',pair&&result?score(board,[pair])+'점':'—'))
  byId('pairs').append(li)
 }
 byId('total').replaceChildren(line('span',result?'합계':'공동 언급 1회당 1점'),line('b',result?(comparing?result.best:result.mine)+'점':'? 점'))
 byId('insight').hidden=!result
 if(result){
   const [a,b]=pairs.slice().sort((p,q)=>score(board,[q])-score(board,[p]))[0]
   byId('insight').textContent=board.names[a]+' · '+board.names[b]+' 두 이름이 '+(week==='practice'?'연습 데이터에서 ':'4주간 ')+board.weights[a][b]+'회 함께 나왔어요.'
 }
 byId('compare').textContent=comparing?'내 조합으로 돌아가기':'최고 조합 보기  +'+((result?.best-result?.mine)||0)+'점'
 byId('compare').hidden=result?.rank===1
}
cards.forEach((c,i)=>c.addEventListener('click',()=>{
 if(result)return
 state=pick(state,i)
 tone(380+state.pairs.length*140+(state.first===null?0:60))
 render()
 if(state.pairs.length===3&&innerWidth<=760)byId('check').scrollIntoView({block:'nearest'})
}))
byId('reset').onclick=()=>{
 state=initial()
 result=null
 comparing=false
 byId('message').textContent=''
 byId('copy').hidden=true
 render()
 cards[0].focus({preventScroll:true})
}
byId('check').onclick=()=>{
 if(result||state.pairs.length!==3)return
 result=solve(board,state.pairs)
 tone(740)
 render()
 document.querySelector('.receipt').scrollIntoView({block:'nearest'})
}
byId('compare').onclick=()=>{comparing=!comparing;render();tone(600)}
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
 text(week==='practice'?'연습용 가상 데이터':'출처: GenRank.com  ·  '+week+' 시작 주까지 4주',1195,34)
 const a=document.createElement('a')
 a.href=image.toDataURL('image/png');a.download='짝꿍문구-'+id+'-'+(round+1)+'.png';a.click()
}
byId('help').onclick=()=>byId('guide').showModal()
byId('close').onclick=()=>byId('guide').close()
byId('sound').onclick=async()=>{
 if(audio){await audio.close();audio=null}
 else if(window.AudioContext){audio=new AudioContext();tone(550)}
 byId('sound').textContent=audio?'소리 켬':'소리 끔'
 byId('sound').setAttribute('aria-pressed',!!audio)
}
byId('share').onclick=async()=>{
 if(location.protocol==='file:'){
   byId('message').textContent='오프라인에서는 도전장 이미지를 저장해 보내세요.'
   return
 }
 const link=new URL(id+'-'+(round+1)+'.html',location.href)
 link.search=new URLSearchParams({beat:result.mine,w:week})
 const text='짝꿍문구 '+topic+' '+(round+1)+'탄에서 '+result.mine+'점! 내 기록을 넘을 수 있을까?'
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
