// Entry point for the forbidden-word note at / and the 20 other card pages.
import {deal} from '../src/deck.mjs'
import {clean,variant} from '../src/note.mjs'
import {relay} from './write.mjs'
import {monitor} from './health.mjs'
import {mountDetective} from './detective.mjs'
const $=id=>document.getElementById(id)
const {cards,theme,week,active}=JSON.parse($('deck').textContent)
mountDetective({cards,theme,week})
let card=cards[active]
const key='word-match-'+theme
let saved,queue,team,perTeam,results,stop,until,current
const buttons=[...document.querySelectorAll('#tokens button')]
let mask=7
const testSentence=()=>{
 const line=clean($('sentence').value)
 const hits=[card.name,relay.word,...card.terms.filter((_,i)=>mask&(1<<i)).map(t=>t.word)].filter(w=>w&&line.includes(clean(w)))
 $('verdict').textContent=!line?'설명을 입력해 주세요.':hits.length?'앗, 이 말을 썼어요! '+hits.join(' · '):'통과! 선택한 금지어와 정답을 피했어요.'
}
function refresh(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',Boolean(mask&(1<<i))))
 const n=card.hits.filter(h=>h&mask).length
 $('coverage').textContent=n+'개'
 ;[...$('marks').children].forEach((dot,j)=>dot.classList.toggle('hit',Boolean(card.hits[j]&mask)))
 $('extra').textContent='금지어가 없는 답변 '+(card.total-n)+'개 · 같은 답변은 한 번만 세요. 실제 대결은 세 단어 모두 금지!'
 if($('sentence').value)testSentence()
}
buttons.forEach((b,i)=>b.onclick=()=>{
 mask^=1<<i
 refresh()
})
if(card.focus){
 function select(focus){
   card=variant(cards[active],focus)
   $('regular').setAttribute('aria-pressed',!focus)
   $('focus').setAttribute('aria-pressed',focus)
   $('modeLabel').textContent=focus?'구별':'기본'
   $('switchMode').textContent=(focus?'기본':'구별')+' 조합으로 쪽지 쓰기 ↑'
   $('sourceLine').textContent='GenRank.com · '+week+' 주 · 다른 답변과 겹침 '+card.other+' / '+card.otherTotal+' ↘'
   buttons.forEach((b,i)=>{
     const t=card.terms[i]
     b.textContent=t.word+' · '+t.count+'건'
     $('words').children[i].textContent=t.word
   })
   mask=7
   refresh()
   $('hint').oninput()
 }
 $('regular').onclick=()=>select(false)
 $('focus').onclick=()=>select(true)
 $('switchMode').onclick=()=>{
   select(card===cards[active])
   $('cardSpace').scrollIntoView({block:'center'})
   $('hint').focus({preventScroll:true})
 }
 select(new URLSearchParams(location.search).get('mode')==='focus')
}
$('practice').onsubmit=e=>{e.preventDefault();testSentence()}
$('sentence').oninput=()=>{$('verdict').textContent=''}
$('paper').onclick=()=>window.print()
$('help').onclick=()=>$('rules').showModal()
$('close').onclick=()=>$('rules').close()
monitor($,week+' 시작 주',week)
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
const missed=()=>cards.filter(c=>saved?.missed?.includes(c.name))
function showRecord(){
 $('saved').textContent=saved?'지난 대결 '+saved.a+' : '+saved.b+' · 누적 '+saved.rounds+'판':''
 $('retryMiss').hidden=!missed().length
 $('retryMiss').textContent='지난번 놓친 '+missed().length+'장부터 도전 →'
}
showRecord()
const stage=$('round')
function node(tag,message,className=''){
 const item=document.createElement(tag)
 item.textContent=message
 item.className=className
 return item
}
function button(label,click,className=''){
 const btn=node('button',label,className)
 btn.onclick=click
 return btn
}
function show(...children){
 stage.replaceChildren(...children,node('small','출처: GenRank.com · '+week+' 시작 주'))
 stage.focus({preventScroll:true})
 window.scrollTo(0,0)
}
function close(){
 clearInterval(stop)
 document.body.classList.remove('playing')
 stage.hidden=true
 showRecord()
 $('begin').focus({preventScroll:true})
}
const teamName=()=>team?'파랑 팀':'빨강 팀'
function handover(){
 show(node('div',teamName()+' 차례','badge'),node('h2','설명자만 보세요!'),node('p','친구가 정답을 맞히면 1점. 금지어를 말하거나 넘기면 0점이에요. 60초 안에 '+perTeam+'장에 도전하세요.'),
 button('준비 완료 · 60초 시작',()=>{
   until=Date.now()+60000
   stop=setInterval(tick,200)
   current=0
   draw()
 },'start'),button('대결 그만두기',close))
}
function start(retry){
 queue=deal(cards,retry?saved.missed:[])
 perTeam=Math.floor(queue.length/2)
 team=0
 results=[[],[]]
 document.body.classList.add('playing')
 stage.hidden=false
 handover()
}
$('begin').onclick=()=>start(false)
$('retryMiss').onclick=()=>start(true)
function tick(){
 const remaining=Math.ceil((until-Date.now())/1000)
 if(remaining<=0){finish();return}
 $('seconds').textContent=remaining+'초'
}
function draw(){
 const item=queue[team*perTeam+current]
 const heading=node('div',teamName()+' · '+(current+1)+' / '+perTeam,'heading')
 const clock=node('b','')
 clock.id='seconds'
 heading.append(clock)
 const box=node('div','','card')
 box.append(node('div','설명할 말','label'),node('h2',item.name),node('div','금지어','ban'),...item.terms.map(t=>node('div','× '+t.word,'word')))
 const controls=node('div','','judge')
 for(const label of ['넘기기','금지어','정답']){
   controls.append(button(label,()=>{
     if(Date.now()>=until){finish();return}
     results[team].push({name:item.name,label})
     if(++current===perTeam)finish()
     else draw()
   }))
 }
 show(heading,box,controls)
 tick()
}
function finish(){
 clearInterval(stop)
 if(!team){team=1;handover();return}
 const [a,b]=results.map(list=>list.filter(r=>r.label==='정답').length)
 const failures=results.flat().filter(r=>r.label!=='정답')
 const review=button('놓친 카드만 A4 인쇄',()=>{
   const sheets=[...document.querySelectorAll('#sheet section')]
   sheets.forEach((el,i)=>el.hidden=!failures.some(f=>f.name===cards[i].name))
   window.print()
   sheets.forEach(el=>el.hidden=false)
 })
 review.hidden=!failures.length
 saved={a,b,missed:failures.map(f=>f.name),rounds:(saved?.rounds||0)+1}
 try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
 const next=failures.length?button('놓친 카드부터 재대결',()=>start(true),'start'):button('다시 섞고 한 판 더',()=>start(false),'start')
 show(node('div','빨강 '+a+' : '+b+' 파랑','badge'),node('h2',a===b?'무승부!':a>b?'빨강 팀 승리!':'파랑 팀 승리!'),
 node('p',failures.length?'다시 연습할 말 · '+saved.missed.join(', '):'넘기거나 금지어를 쓴 카드가 없어요.'),next,review,button('카드 고르기로 돌아가기',close))
}
