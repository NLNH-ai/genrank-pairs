import {clean,readNote,cardFile} from '../src/note.mjs'
import {chooseReply} from '../src/relay.mjs'
import {todaysNote} from '../src/inbox.mjs'
import {koreaDay} from '../src/letters.mjs'
const $=id=>document.getElementById(id)
const decks=JSON.parse($('sets').textContent)
const today=()=>koreaDay(Date.now())
let rollover
function openNote(){
 clearTimeout(rollover)
 $('picks').replaceChildren()
 $('picks').hidden=true
 $('from').textContent='친구가 보낸'
 $('guess').reset()
 $('guess').hidden=true
 $('passOn').hidden=true
 $('continue').removeAttribute('href')
 $('back').href='index.html'
 $('back').className='start'
 $('back').textContent='나도 문제 내기 →'
 $('topic').textContent='짝꿍문구'
 for(const id of ['reply','rulesNote','inherited','matchReason','leg'])$(id).textContent=''
 const daily=location.hash==='#today'
 const note=daily?todaysNote(decks.film,today()):readNote(location.hash,decks)
 if(!note){
   $('clue').textContent='이번 주에 열 수 없는 쪽지예요. 새 문제를 만들어 보세요.'
   return
 }
 const {text,card,theme,relay,index,week}=note
 $('clue').textContent=text
 $('topic').textContent=(theme==='film'?'한국 영화':'보드게임')+(relay.word?' · 릴레이 '+relay.depth+'번째':'')
 $('guess').hidden=daily
 let tries=0
 const end=correct=>{
   $('guess').hidden=true
   $('picks').hidden=true
   if(daily&&correct){
     try{localStorage.setItem('jjakkung-inbox',String(note.day))}catch{}
   }
   $('reply').textContent=(correct?tries+'번 만에 정답! ':'정답은 ')+card.name
   $('rulesNote').textContent=card.terms.map(t=>t.word).join(' · ')+' 중 하나 이상이 관련 AI 답변 '+card.total+'개 중 '+card.covered+'개에 나왔어요.'+(relay.word?' 지난 힌트에서 받은 금지어는 ‘'+relay.word+'’였어요.':'')
   $('back').href=cardFile(theme,0)
   const next=correct&&relay.depth<99&&chooseReply(decks[theme].cards,index,text)
   if(!next)return
   const route=new URL(cardFile(theme,next.index),location.href)
   route.hash=new URLSearchParams({ban:next.word,depth:relay.depth+1,w:week}).toString()
   $('continue').href=route.href
   $('inherited').textContent='‘'+next.word+'’'
   const target=decks[theme].cards[next.index]
   const match=target.echoes.find(t=>t.word===next.word)
   if(match)$('matchReason').textContent='다음 카드의 AI 답변 '+target.total+'개 중 '+match.count+'개에 이 표현이 나왔어요.'
   $('leg').textContent=relay.depth+' → '+(relay.depth+1)+'번째'
   $('passOn').hidden=false
   $('back').textContent='일반 쪽지 새로 쓰기'
   $('back').className='plainBack'
 }
 if(daily){
   $('from').textContent='문구점에서 온'
   $('topic').textContent='오늘의 한국 영화 · 세 편 중 하나를 골라요'
   $('picks').hidden=false
   for(const choice of note.choices){
     const button=document.createElement('button')
     button.textContent=choice
     button.onclick=()=>{
       if(today()!==note.day){openNote();return}
       tries++
       if(choice===card.name){end(true);return}
       button.disabled=true
       $('reply').textContent='다른 영화예요. 다시 골라 보세요.'
     }
     $('picks').append(button)
   }
   rollover=setTimeout(openNote,(note.day+1)*86400000-9*3600000-Date.now()+50)
   return
 }
 $('guess').onsubmit=e=>{
   e.preventDefault()
   tries++
   if(clean($('answer').value)===clean(card.name))end(true)
   else $('reply').textContent='다른 답을 생각해 봐요. '+tries+'번 시도했어요.'
 }
 $('reveal').onclick=()=>end(false)
}
window.addEventListener('hashchange',openNote)
openNote()
