import {menus,match,swaps} from '../src/lunch.mjs'
import {monitor} from './health.mjs'
const el=id=>document.getElementById(id)
const {weeks,models,code}=JSON.parse(el('orders').textContent)
const today=weeks[0]
const query=new URLSearchParams(location.search)
const valid=value=>/^[0-3]{3}$/.test(value)
const friend=query.get('week')===today.week&&valid(query.get('friend'))?query.get('friend'):null
const title=indices=>indices.map(i=>models[i]).join(' + ')||'일치 없음'
const orderName=order=>menus.map((m,i)=>m.brands[order[i]]).join(' · ')
const result=el('result')
const buttons=[...document.querySelectorAll('[data-menu]')]
let selected=['','',''],last=''
try{last=localStorage.getItem('lunch-order')}catch{}
el('replay').hidden=!valid(last)
if(friend)el('guide').textContent='친구가 보낸 식권이에요. 세 가지를 골라 비교해요.'
else if(query.has('friend'))el('guide').textContent='이전 식권은 만료됐어요. 이번 주 메뉴를 골라요.'
const start=result.cloneNode(true)
const text=(tag,value,css)=>{
 const item=document.createElement(tag)
 item.textContent=value
 if(css)item.className=css
 return item
}
function row(css,...values){
 const div=text('div','',css)
 div.append(...values)
 return div
}
function display(order){
 const {leaders,rows}=match(today,order)
 const alternatives=swaps(today,order).filter(x=>x.flipped)
 const weekResults=weeks.map(w=>match(w,order))
 const stable=weekResults.filter(x=>x.leaders.some(i=>leaders.includes(i))).length
 result.replaceChildren(text('p',orderName(order),'fine'),text('h2',title(leaders),'winner'))
 result.append(text('p',leaders.length?(leaders.length>1?'공동 ':'')+'1위 · '+rows[0].total+' / 12점 · 4주 중 '+stable+'주 선두 겹침':'세 메뉴 모두 언급되지 않았어요.'))
 if(friend){
   const common=menus.filter((m,i)=>friend[i]===order[i]).length
   const their=match(today,friend).leaders
   const same=their.some(i=>leaders.includes(i))
   result.append(text('p','친구와 '+common+'개 메뉴 일치 · '+(same?'같은 1위가 있어요!':'서로 다른 짝꿍!')),text('p','친구 주문 '+orderName(friend)+' → '+title(their),'fine'))
 }
 const prev=weekResults[1]
 result.append(text('p','지난주 1위는 '+title(prev.leaders)+'. 한 메뉴만 바꾸는 9가지 중 '+alternatives.length+'가지에서 이번 주 1위가 전부 바뀌어요.'))
 if(alternatives.length){
   const alt=alternatives[0]
   const flip=text('button',menus[alt.i].brands[order[alt.i]]+' → '+menus[alt.i].brands[alt.next[alt.i]]+' 교환해 보기','flip')
   flip.onclick=()=>choose(alt.next)
   result.append(flip)
 }
 const evidence=text('details','')
 evidence.append(text('summary','내 점수표와 4주 변화 보기'),text('p','버거 · 치킨 · 피자 순서로 각 4점 만점이에요.','fine'))
 for(const r of rows)evidence.append(row('score',text('span',models[r.index]),text('b',r.points.join(' + ')),text('strong',r.total+'점')))
 for(const [i,w] of weeks.entries())evidence.append(row('week',text('time',w.week),text('b',title(weekResults[i].leaders)+' · '+weekResults[i].rows[0].total+'점')))
 const link=text('a','출처: GenRank.com · 질문과 배점 ↓','question')
 link.href='#proof'
 evidence.append(link)
 result.append(evidence)
 el('actions').hidden=false
 el('message').textContent=''
 el('copy').hidden=true
 const slip=document.querySelector('.print')
 slip.classList.remove('printed')
 requestAnimationFrame(()=>slip.classList.add('printed'))
 try{localStorage.setItem('lunch-order',order)}catch{}
 if(innerWidth<=880||el('ticket').getBoundingClientRect().top<0){
   el('ticket').focus({preventScroll:true})
   el('ticket').scrollIntoView({block:'start'})
 }
}
function sync(){
 buttons.forEach(b=>b.setAttribute('aria-pressed',selected[b.dataset.menu]===b.dataset.item))
 const count=selected.filter(Boolean).length
 el('progress').textContent=count+' / 3 선택'+(count===3?' 완료':'')
 if(count===3)display(selected.join(''))
 else if(count){
   const missing=menus.filter((_,i)=>!selected[i]).map(m=>m.label)
   result.replaceChildren(text('h2',missing.join(' · ')+'도 골라요'),text('p',selected.map((j,i)=>menus[i].brands[j]).filter(Boolean).join(' · ')))
 }
}
function choose(order){
 selected=Array.from(order)
 sync()
}
buttons.forEach(b=>b.onclick=()=>{
 selected[b.dataset.menu]=b.dataset.item
 sync()
})
document.addEventListener('click',e=>{
 if(e.target.closest('.example'))choose(code)
 if(e.target.closest('[href="#proof"]'))el('proof').open=true
})
el('edit').onclick=()=>{
 document.querySelector('.pad').scrollIntoView({block:'center'})
 buttons[0].focus({preventScroll:true})
}
el('reset').onclick=()=>{
 selected=['','','']
 result.replaceChildren(...start.cloneNode(true).childNodes)
 el('actions').hidden=true
 sync()
}
el('replay').onclick=()=>choose(last)
el('share').onclick=async()=>{
 const order=selected.join('')
 const url=new URL('lunch.html',location.href)
 url.search=new URLSearchParams({week:today.week,friend:order})
 const message='내 점심 짝꿍은 '+title(match(today,order).leaders)+'! 같은 메뉴를 골랐을까?'
 if(url.protocol==='file:'){el('message').textContent='공개 웹에서 도전장을 보낼 수 있어요.';return}
 try{
   if(navigator.share&&!['127.0.0.1','localhost'].includes(url.hostname))await navigator.share({title:'짝꿍문구',text:message,url:url.href})
   else{await navigator.clipboard.writeText(message+' '+url.href);el('message').textContent='친구에게 보낼 주소를 복사했어요.'}
 }catch(error){
   if(error.name==='AbortError')return
   el('copy').value=url.href
   el('copy').hidden=false
   el('copy').select()
   el('message').textContent='선택한 주소를 복사해 주세요.'
 }
}
monitor(el,today.week+' 시작 주',today.week)
