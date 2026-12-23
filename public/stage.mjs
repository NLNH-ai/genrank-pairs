import {score,compare,challenge} from '../src/matinee.mjs'
import {monitor} from './health.mjs'
import {openShowtime} from './showtime.mjs'
import {setupFamily} from './family.mjs'

const byId=id=>document.getElementById(id)
const show=JSON.parse(byId('show').textContent)
const {week,level,prior}=show
const {items,limit,theme}=level
const tickets=[...byId('bill').children],seats=[...document.querySelectorAll('.seat')]
const spaces=mask=>seats.flatMap((_,i)=>mask&(1<<i)?[i+1]:[])
const key='theater-v1-'+week
const labels=chosen=>chosen.map(i=>items[i].name).join(' · ')
const top=Array.from({length:limit},(_,i)=>i)
let chosen=[],focus=-1,won=false
const result=ids=>score(ids.map(i=>items[i]))
const weeks=[{week,masks:items.map(t=>t.mask)},...prior]
const goal=prior.length?challenge(weeks):null
const hall=document.querySelector('.chairs')
let longRun=false

function mode(active){
 if(!goal)return
 longRun=active
 byId('marathon').setAttribute('aria-pressed',String(active))
 byId('marathon').textContent=active?'한 주로 돌아가기':'3주 도전'
 document.querySelector('.intro h2').textContent=active?'세 편으로 3주 최고점 '+goal.best+'점에 도전':'세 편으로 여섯 자리를 채워요'
 document.querySelector('.intro p').textContent=active?'한 줄에 한 주씩, 켜진 자리를 모두 더해요.':'의자 하나는 AI 답변 하나예요. 만석이면 가족 투표가 열려요.'
 hall.classList.toggle('triple',active)
 hall.replaceChildren(...(active?weeks.flatMap(({week},row)=>{
   const date=document.createElement('b')
   date.textContent=week.slice(5).replace('-','/')
   return [date,...seats.map((_,i)=>{
     const button=document.createElement('button')
     const index=row*6+i
     button.onclick=()=>{focus=focus===index?-1:index;paint()}
     return button
   })]
 }):seats))
}

function matches(i){
 return focus>=0&&!!(weeks[Math.floor(focus/6)].masks[i]&(1<<(focus%6)))
}

function league({rounds,total}){
 hall.querySelectorAll('button').forEach((button,n)=>{
   const r=Math.floor(n/6),i=n%6
   const on=!!(rounds[r].mask&(1<<i))
   button.classList.toggle('on',on)
   button.classList.toggle('highlight',focus===n)
   button.textContent=on?'✓':i+1
   button.setAttribute('aria-label',weeks[r].week+' 주 '+(i+1)+'번 '+(on?'채운 자리':'빈자리')+' 단서')
 })
 byId('filled').textContent=total+'/18'
 byId('status').textContent=won?'최고점!':'목표 '+goal.best
 if(focus>=0)return
 const tally=rounds.map(r=>r.filled).join(' + ')+' = '+total+'점'
 byId('cue').textContent=won?tally+'! 최고점 조합은 '+goal.winners+'개예요.':tally+' · '+(chosen.length<limit?'빈자리를 눌러 후보를 찾아보세요.':'한 편을 바꿔 더 채워 보세요.')
}

function progress(){
 let count=0
 try{
   if(result(chosen).filled===6&&chosen.length===limit)localStorage.setItem(key+'-'+level.id,'1')
   for(const link of document.querySelectorAll('.more [data-id]')){
     if(localStorage.getItem(key+'-'+link.dataset.id)==='1'){
       link.classList.add('done')
       count++
     }
   }
   byId('record').textContent='이 기기에서 만석 '+count+' / '+document.querySelectorAll('.more [data-id]').length
 }catch{byId('record').textContent='이 브라우저에서는 기록이 저장되지 않아요'}
}

function replay(){
 const panel=byId('past')
 const ids=chosen.length?chosen:top
 const heading=document.createElement('h2')
 heading.textContent='같은 조합을 다른 주에 대입하면?'
 const names=document.createElement('p')
 names.textContent=(chosen.length?'내 선택':'이번 주 등장 횟수 상위')+' · '+labels(ids)
 panel.replaceChildren(heading,names)
 const {rounds,total}=compare(weeks,ids)
 const totals=weeks.map(({week},i)=>{
   const row=document.createElement('div')
   const {filled,overlap,mask}=rounds[i]
   row.className='week'
   row.innerHTML=`<b>${week.slice(5).replace('-','/')} 주</b><span aria-hidden="true">${seats.map((_,i)=>'<i class="'+(mask&(1<<i)?'on':'')+'"></i>').join('')}</span><strong>${filled}/6</strong><small>겹침 ${overlap}</small>`
   panel.append(row)
   return filled
 })
 const note=document.createElement('p')
 note.textContent=totals[0]===6&&totals.slice(1).every(n=>n<6)?'이번 주에만 만석이에요. ':totals[0]<6&&totals.slice(1).includes(6)?'지금은 빈자리가 있지만, 만석이던 주가 있어요. ':''
 note.textContent+='매주 같은 질문에 대한 답변 6개를 따로 셌어요. 자리 번호는 주마다 새로 붙여요.'
 panel.append(note)
 const sum=document.createElement('b')
 sum.textContent='합계 '+total+'/18 · 이번 주 후보 '+level.combos+'조합 중 최고 '+goal.best+'점 ('+goal.winners+'조합)'
 panel.append(sum)
}

function explain(match){
 if(focus>=0){
   const ids=items.flatMap((_,i)=>matches(i)?[i]:[])
   return (focus%6+1)+'번에 나온 후보 · '+(labels(ids)||'이번 주 후보에는 없어요.')
 }
 const {filled,mask,overlap,perfect}=match
 if(!chosen.length)return show.previous?'이 주의 상위 세 편은 만석일까요?':'작품을 누르면 그 이름이 나온 자리가 켜져요.'
 if(won){
   if(perfect)return '겹침 없이 만석! '+level.combos+'개 조합 중 '+level.perfect+'개만 가능해요.'
   return '만석! '+(overlap+6)+'번 등장 · 겹침 '+overlap+'회'+(level.perfect?' · 겹침 0에도 도전해 보세요.':' · 이제 함께 투표해 보세요.')
 }
 const gap=spaces(63^mask)
 if(chosen.length===limit){
   if(filled===3&&show.repeat?.every(i=>chosen.includes(i))){
     return '세 편 모두 '+spaces(mask).join('·')+'번에 몰렸어요. 한 편씩 바꿔 보세요.'
   }
   const free=[...chosen].reverse().find(i=>result(chosen.filter(j=>j!==i)).filled===filled)
   return gap.join('·')+'번이 비었어요. '+(free!==undefined?'‘'+items[free].name+'’ 없이도 '+filled+'자리예요.':'한 장을 다시 눌러 바꿔 보세요.')
 }
 if(chosen.length>1&&items[chosen[0]].mask===items[chosen[1]].mask)return '두 작품이 나온 답변이 똑같아요! 한 장을 바꿔 보세요.'
 if(gap.length===1)return gap[0]+'번만 비었어요. 빈자리를 눌러 단서를 보세요.'
 return '남은 선택 '+(limit-chosen.length)+'개 · '+(gap.length?gap.join('·')+'번이 비었어요.':'여섯 자리 모두 켜졌어요.')
}

function paint(){
 const match=result(chosen)
 const combined=longRun&&compare(weeks,chosen)
 won=(longRun?combined.total===goal.best:match.filled===6)&&chosen.length===limit
 byId('filled').textContent=match.filled+'/6'
 byId('picked').textContent=chosen.length+' / '+limit
 byId('status').textContent=won?'만석!':chosen.length?'겹침 '+match.overlap+'회':'상영 준비'
 byId('cue').textContent=explain(match)
 byId('vote').hidden=!won
 byId('top').hidden=won||chosen.every(i=>top.includes(i))&&chosen.length===limit
 byId('actions').hidden=byId('top').hidden&&!won
 byId('hint').textContent=focus>=0?'단서 닫기':won?'자리 보기':'빈자리 힌트'
 document.querySelector('.stage').classList.toggle('won',won)
 if(longRun)league(combined)
 else seats.forEach((seat,i)=>{
   const here=chosen.filter(j=>items[j].mask&(1<<i))
   seat.classList.toggle('on',!!here.length)
   seat.classList.toggle('highlight',focus===i)
   seat.setAttribute('aria-pressed',String(focus===i))
   seat.setAttribute('aria-label',(i+1)+'번 자리, '+(here.length?labels(here):'빈자리')+', 후보 보기')
   seat.lastElementChild.textContent=here.length>1?'×'+here.length:here.length?'✓':''
 })
 tickets.forEach((button,i)=>{
   button.setAttribute('aria-pressed',String(chosen.includes(i)))
   button.classList.toggle('match',matches(i))
   const gain=spaces(items[i].mask&~match.mask).length
   const preview=!longRun&&chosen.length>0&&chosen.length<limit&&!chosen.includes(i)
   button.lastElementChild.innerHTML=preview?(gain?'+'+gain:'0')+'<small>자리</small>':items[i].count+'<small>회</small>'
   button.classList.toggle('adds',preview&&gain>0)
 })
 byId('basket').hidden=!chosen.length
 if(show.repeat)byId('lastCast').hidden=!!chosen.length||longRun
 byId('miniScore').textContent=byId('filled').textContent
 byId('cast').replaceChildren(...chosen.map(i=>{
   const b=document.createElement('button')
   b.textContent=items[i].name+' ×'
   b.setAttribute('aria-label',items[i].name+' 빼기')
   b.onclick=()=>select(chosen.filter(n=>n!==i))
   return b
 }))
 document.querySelector('.counter small').textContent=!longRun&&chosen.length&&chosen.length<limit?'추가로 켜지는 자리 수':'점 6개는 좌석 순서예요'
 if(!byId('past').hidden)replay()
 progress()
}

function select(indices){
 chosen=indices
 focus=-1
 paint()
 if(location.hash.startsWith('#week='))history.replaceState(null,'',location.pathname+location.search)
}

function toggle(button,id){
 const panel=byId(id)
 byId(button).onclick=()=>{
   if(panel.hidden&&id==='past')replay()
   panel.hidden=!panel.hidden
   byId(button).setAttribute('aria-expanded',String(!panel.hidden))
   if(!panel.hidden)panel.scrollIntoView({block:'nearest'})
 }
}

function restore(){
 const params=new URLSearchParams(location.hash.slice(1))
 const raw=params.get('pick')
 const ids=raw?.split('.').map(Number)
 mode(!!goal&&params.get('span')==='3')
 if(params.get('week')===week&&/^\d{1,2}(\.\d{1,2}){1,2}$/.test(raw)&&ids.length===limit&&
   new Set(ids).size===limit&&ids.every(i=>items[i])&&(longRun?compare(weeks,ids).total===goal.best:result(ids).filled===6))chosen=ids
 else chosen=[]
 focus=-1
 paint()
 if(raw&&!chosen.length)byId('cue').textContent='다른 주차이거나 유효하지 않은 초대예요. 새 조합을 골라 보세요.'
}

function start(){
 monitor(byId,week+' 주',week)
 const family=theme==='film'?setupFamily(show,indices=>{
   mode(false)
   select(indices)
   byId('play').scrollIntoView({block:'start'})
 }):null
 tickets.forEach((button,i)=>button.onclick=()=>{
   if(chosen.includes(i))return select(chosen.filter(n=>n!==i))
   if(chosen.length===limit){
     byId('cue').textContent='먼저 바꿀 작품을 한 번 더 눌러 빼 주세요.'
     return
   }
   select([...chosen,i])
 })
 seats.forEach((seat,i)=>seat.onclick=()=>{
   focus=focus===i?-1:i
   paint()
 })
 byId('hint').onclick=()=>{
   const rows=longRun?compare(weeks,chosen).rounds:[result(chosen)]
   const gaps=rows.flatMap((row,r)=>spaces(63^row.mask).map(n=>({
     index:r*6+n-1,options:weeks[r].masks.filter(mask=>mask&(1<<(n-1))).length
   }))).filter(t=>t.options).sort((a,b)=>a.options-b.options)
   focus=focus!==-1?-1:gaps[0]?.index??0
   paint()
 }
 byId('top').onclick=()=>select(top)
 if(show.repeat)byId('lastCast').onclick=()=>select(show.repeat)
 byId('reset').onclick=()=>select([])
 byId('vote').onclick=()=>{
   if(!won)return
   const url=new URL(location.pathname,location.origin)
   url.hash=new URLSearchParams({week,pick:chosen.join('.')}).toString()
   if(longRun)url.hash+='&span=3'
   const names=chosen.map(i=>items[i].name)
   const callbacks=family?{onWinner:name=>family.onWinner(name,names),onReturn:family.onReturn}:{}
   openShowtime({names,theme,week,url:url.href,...callbacks})
 }
 byId('genre').onchange=e=>location.assign(e.target.value)
 if(prior.length){
   toggle('pastToggle','past')
   byId('marathon').onclick=()=>{mode(!longRun);select(chosen)}
 }
 toggle('proofToggle','facts')
 window.addEventListener('hashchange',restore)
 restore()
}

if(location.search.includes('mode=focus')||/^#(detective|lab|cardSpace|write|ban|deck|inbox|today|relay|rules|album)/.test(location.hash)){
 location.replace('film-card-0.html'+location.search+location.hash)
}else start()
