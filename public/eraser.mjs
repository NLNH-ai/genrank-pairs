import {record} from '../src/eraser.mjs'
import {koreaDay} from '../src/letters.mjs'
import {monitor} from './health.mjs'
const $=id=>document.getElementById(id)
const {c,index}=JSON.parse($('case').textContent)
const key='question-eraser-'+c.week
const links=[...document.querySelectorAll('nav a')]
const answer=Number(c.clue.hits[1]>0)
const words=[...document.querySelectorAll('#terms button')]
const slot=koreaDay(Date.now())%links.length
$('daily').href=links[slot].href
let log={}
try{log=JSON.parse(localStorage.getItem(key))||{}}catch{}
function progress(){
 let done=0,right=0,next
 for(let i=1;i<=links.length;i++){
   const k=(index+i)%links.length
   if([0,1].includes(log[k])){
     links[k].dataset.mark=log[k]?'✓':'×'
     done++
     right+=log[k]
   }else if(!next)next=links[k]
 }
 $('progress').textContent='해결 '+done+' / '+links.length+'건　·　첫 추리 정답 '+right+'건'
 if(next)$('next').href=next.href
 else $('next').textContent=right+'개 정답 · 다시 풀기'
}
function inspect(t){
 $('outcome').textContent='‘'+t.word+'’  '+t.hits[0]+' 대 '+t.hits[1]
 words.forEach(el=>el.setAttribute('aria-pressed',el.textContent===t.word))
 document.querySelectorAll('.proof').forEach((row,i)=>{
   const n=c.sides[i].n,h=t.hits[i]
   row.querySelector('b').textContent=h+' / '+n
   row.querySelector('.score div').replaceChildren(...Array.from({length:n},(_,j)=>{
     const dot=document.createElement('i')
     if(j<h)dot.className='hit'
     return dot
   }))
 })
 const gap=Math.round(t.gap*100)
 const tip=t.echo?'질문에도 적힌 표현이라 출제에서 뺐어요.':t.hits.includes(0)?'질문에 없는 말인데 한쪽에만 등장했어요.':'두 쪽에 모두 등장한 표현이에요.'
 $('fact').textContent='등장 비율 차이 '+gap+'%p · '+tip
}
document.querySelectorAll('[data-pick]').forEach((el,i)=>el.onclick=()=>{
 log=record(log,index,i,answer)
 try{localStorage.setItem(key,JSON.stringify(log))}catch{}
 progress()
 $('choices').hidden=true
 $('result').hidden=false
 $('verdict').textContent=(answer===i?'맞혔어요!':'아쉬워요!')+' 정답은 '+(answer?'B':'A')+'예요.'
 inspect(c.clue)
 $('result').focus({preventScroll:true})
 $('result').scrollIntoView({block:'nearest'})
})
words.forEach((el,i)=>el.onclick=()=>inspect(c.terms[i]))
$('share').onclick=async()=>{
 const link=location.href.split('#')[0]
 try{
   await navigator.clipboard.writeText('두 질문 모두 '+c.name+' 등장! AI가 ‘'+c.clue.word+'’까지 쓴 건 어느 쪽일까? '+link)
   $('share').textContent='복사 완료!'
 }catch{
   $('link').hidden=false
   $('link').value=link
   $('link').select()
 }
}
progress()
monitor($,c.week+' 시작 주',c.week)
