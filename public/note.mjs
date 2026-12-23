import {clean,readNote,cardFile} from '../src/note.mjs'
import {chooseReply} from '../src/relay.mjs'
import {todaysNote} from '../src/inbox.mjs'
import {koreaDay} from '../src/letters.mjs'
import {previousFrames,previewRoute} from '../src/reel.mjs'
import {downloadTicket} from './ticket.mjs'
import {souvenir} from '../src/encore.mjs'
import {offerPlan} from './plan.mjs'
const $=id=>document.getElementById(id)
const decks=JSON.parse($('sets').textContent)
const today=()=>koreaDay(Date.now())
let rollover
function openNote(){
 clearTimeout(rollover)
 $('ballot').hidden=$('fold').hidden=$('plan').hidden=true
 $('opened').hidden=false
 $('plan').onclick=null
 $('openFold').onclick=null
 $('leavePlan').textContent='기념표로 돌아가기'
 $('picks').replaceChildren()
 $('picks').hidden=true
 $('from').textContent='친구가 보낸'
 $('guess').reset()
 $('guess').hidden=true
 $('passOn').hidden=true
 $('reel').hidden=true
 $('ticketError').textContent=''
 document.getElementById('afterShow')?.remove()
 $('frames').replaceChildren()
 $('continue').removeAttribute('href')
 $('back').href=cardFile('film',0)
 $('back').className='start'
 $('back').textContent='나도 문제 내기 →'
 $('topic').textContent='짝꿍문구'
 for(const id of ['reply','rulesNote','inherited','matchReason','leg'])$(id).textContent=''
 const daily=location.hash==='#today'
 const params=new URLSearchParams(location.hash.slice(1))
 if(params.has('pick')&&/^\d{1,2}$/.test(params.get('pick'))&&params.get('w')===decks.film.week){
   const tour=previewRoute(decks.film.cards,Number(params.get('pick')),params.get('word'))
   if(tour){
     offerPlan(decks.film,'film',tour.frames,tour.words)
     return
   }
 }
 const note=daily?todaysNote(decks.film,today()):readNote(location.hash,decks)
 if(!note){
   $('clue').textContent='이번 주에 열 수 없는 쪽지예요. 새 문제를 만들어 보세요.'
   return
 }
 const {text,card,theme,relay,index,week}=note
 if(!daily&&new URLSearchParams(location.hash.slice(1)).get('fold')==='1'){
   $('opened').hidden=true
   $('fold').hidden=false
   $('openFold').onclick=()=>{
     $('fold').hidden=true
     $('opened').hidden=false
     $('answer').focus({preventScroll:true})
   }
 }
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
   if(!correct)return
   const prior=previousFrames(new URLSearchParams(location.hash.slice(1)),decks[theme].cards,index,relay.depth)
   const frames=[...prior,index]
   const titles=frames.map(i=>decks[theme].cards[i].name)
   $('reel').hidden=false
   $('reelTitle').textContent=frames.length===3?'우리가 이은 세 컷':'둘이 고르기까지 '+(3-frames.length)+'번 더 맞혀요'
   for(let i=0;i<3;i++){
     const el=document.createElement('li')
     el.textContent=titles[i]??'？'
     if(i===titles.length-1)el.className='current'
     $('frames').append(el)
   }
   $('souvenir').hidden=frames.length!==3
   if(frames.length===3){
     if(new Set(titles).size===3)offerPlan(decks[theme],theme,frames)
     else $('reelTitle').textContent='세 컷 완성! 다른 제목을 이어야 둘이 고를 수 있어요.'
     const record=souvenir(theme,titles,today())
     if(record)try{
       localStorage.setItem('reel-'+record.day%2,JSON.stringify(record))
       const invite=document.createElement('small')
       invite.id='afterShow'
       invite.textContent='내일 여기서 가운데 제목을 맞혀요. 오늘의 마지막 세 제목은 이 기기에 남아요.'
       $('souvenir').after(invite)
     }catch{}
   }
   $('souvenir').onclick=()=>downloadTicket(titles,relay.depth,week,theme).catch(()=>{
     $('ticketError').textContent='기념표를 저장할 수 없어요. 다시 시도해 주세요.'
   })
   const next=correct&&relay.depth<99&&chooseReply(decks[theme].cards,index,text)
   if(!next)return
   const route=new URL(cardFile(theme,next.index),location.href)
   route.hash=new URLSearchParams({ban:next.word,depth:relay.depth+1,w:week,frames:frames.slice(-2).join(',')}).toString()
   $('continue').href=route.href
   $('inherited').textContent='‘'+next.word+'’'
   const split=text.normalize('NFKC').split(next.word)
   if(split.length>1){
     const cut=document.createElement('mark')
     cut.textContent=next.word
     $('clue').replaceChildren(split.shift(),cut,split.join(next.word))
   }
   const target=decks[theme].cards[next.index]
   $('continue').textContent='‘'+target.name+'’ 힌트 쓰기'
   const match=target.echoes.find(t=>t.word===next.word)
   $('matchReason').textContent=match?'‘'+target.name+'’ 관련 AI 답변 '+target.total+'개 중 '+match.count+'개에 나온 말이에요.':'앞 힌트에서 받은 이 말도 피해서 쓰세요.'
   $('leg').textContent=relay.depth+' → '+(relay.depth+1)+'번째'
   $('passOn').hidden=false
   $('back').textContent='일반 쪽지 새로 쓰기'
   $('back').className='plainBack'
   $('answer').blur()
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
