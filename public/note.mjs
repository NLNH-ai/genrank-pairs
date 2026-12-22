import {clean,readNote} from '../src/note.mjs'
const $=id=>document.getElementById(id)
const decks=JSON.parse($('sets').textContent)
const note=readNote(location.hash,decks)
if(!note)$('clue').textContent='이번 주에 열 수 없는 쪽지예요. 새 문제를 만들어 보세요.'
else{
 const {text,card,theme}=note
 $('clue').textContent=text
 $('topic').textContent=theme==='film'?'한국 영화':'보드게임'
 $('guess').hidden=false
 let tries=0
 const end=correct=>{
   $('guess').hidden=true
   $('reply').textContent=(correct?tries+'번 만에 정답! ':'정답은 ')+card.name
   $('rulesNote').textContent='금지어는 '+card.terms.map(t=>t.word).join(' · ')+'. 관련 AI 답변 '+card.total+'개 중 '+card.covered+'개에 등장한 단어예요.'
   $('back').href=theme==='film'?'film-card-0.html':'games.html'
 }
 $('guess').onsubmit=e=>{
   e.preventDefault()
   tries++
   if(clean($('answer').value)===clean(card.name))end(true)
   else $('reply').textContent='다른 답을 생각해 봐요. '+tries+'번 시도했어요.'
 }
 $('reveal').onclick=()=>end(false)
}
