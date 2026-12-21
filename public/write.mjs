import {inspect,stamps} from '../src/note.mjs'
import {koreaDay} from '../src/letters.mjs'
const $=id=>document.getElementById(id)
const {cards,theme,active,week}=JSON.parse($('deck').textContent)
let link=''
function diary(mark=false){
 const day=koreaDay(Date.now())
 const storage='jjakkung-note-days'
 let days=[]
 try{
   const value=JSON.parse(localStorage.getItem(storage))
   if(Array.isArray(value))days=value
 }catch{}
 const progress=stamps(mark?[...days,day]:days,day)
 if(mark)try{localStorage.setItem(storage,JSON.stringify(progress.days))}catch{}
 const index=day%cards.length
 $('dailyLink').href=index?theme+'-card-'+index+'.html':theme==='film'?'index.html':'games.html'
 $('dailyLink').textContent='오늘의 카드 · '+cards[index].name+' ↗'
 $('streak').textContent=progress.streak+'일 연속'
 $('dates').replaceChildren(...progress.week.map((checked,i)=>{
   const date=new Date((day-6+i)*86400000).toISOString().slice(5,10)
   const d=document.createElement('span')
   d.textContent=checked?'✓':date.slice(-2)
   d.classList.toggle('stamped',checked)
   d.setAttribute('aria-label',date+(checked?' 완료':' 미완료'))
   return d
 }))
}
diary()
$('write').onsubmit=e=>{
 e.preventDefault()
 const line=$('hint').value.trim()
 const {hits,ok}=inspect(cards[active],line)
 $('notice').textContent=ok?'통과! 오늘 도장을 찍었어요. 친구에게는 힌트만 보여요.':hits.length?'이 말은 바꿔 볼까요? '+hits.join(' · '):'서로 다른 글자를 써서 6자 이상으로 설명해 주세요.'
 $('sealActions').hidden=!ok
 if(!ok)return
 diary(true)
 const url=new URL('note.html',location.href)
 url.hash=new URLSearchParams({w:week,set:theme,n:active,hint:line}).toString()
 link=url.href
}
$('hint').oninput=()=>{
 $('manual').hidden=$('sealActions').hidden=true
 $('notice').textContent=''
}
$('previewHint').onclick=()=>location.assign(link)
$('copyHint').onclick=async()=>{
 if(location.protocol==='file:'){$('notice').textContent='공개 사이트에서 링크를 만들어 주세요.';return}
 try{
   await navigator.clipboard.writeText(link)
   $('notice').textContent='복사했어요. 친구에게 붙여넣어 보내세요.'
 }catch{
   $('manual').hidden=false
   $('manual').value=link
   $('manual').select()
   $('notice').textContent='선택한 주소를 복사해 주세요.'
 }
}
