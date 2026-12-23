import {leaders,showtimePlan,validLineup} from '../src/showtime.mjs'

function element(tag,text='',id=''){
 const el=document.createElement(tag)
 if(text)el.textContent=text
 if(id)el.id=id
 return el
}

function button(text,id,action){
 const el=element('button',text,id)
 el.type='button'
 el.onclick=action
 return el
}

function appointment(details){
 const box=element('div','','showPlan')
 const label=element('label','약속 일시 · 한국 시간 (선택)')
 const input=element('input','','showWhen')
 input.type='datetime-local'
 label.htmlFor=input.id
 const status=element('p','','planStatus')
 status.setAttribute('role','status')
 input.setAttribute('aria-describedby',status.id)
 const fallback=element('textarea','','manualPlan')
 fallback.readOnly=true
 fallback.rows=4
 fallback.setAttribute('aria-label','직접 복사할 약속 문구')
 const copy=button('약속 문구 복사','copyPlan',async()=>{
   const plan=refresh()
   if(!plan)return
   try{
     await navigator.clipboard.writeText(plan.text)
     status.textContent='복사했어요. 가족 대화방에 붙여 넣어 보세요.'
   }catch{
     fallback.value=plan.text
     fallback.hidden=false
     fallback.focus()
     fallback.select()
     status.textContent='아래 문구를 직접 복사해 주세요.'
   }
 })
 const save=button('일정 파일 받기 (.ics)','saveCalendar',()=>{
   const plan=refresh()
   if(!plan?.ics)return
   try{
     const link=element('a')
     link.download='빈자리극장.ics'
     link.href=URL.createObjectURL(new Blob([plan.ics],{type:'text/calendar;charset=utf-8'}))
     setTimeout(()=>URL.revokeObjectURL(link.href),30000)
     link.click()
     status.textContent='받은 파일을 캘린더로 열어 일정을 추가하세요.'
   }catch{
     status.textContent='파일을 만들지 못했어요. 약속 문구를 복사해 주세요.'
   }
 })
 function refresh(){
   const plan=input.validity.badInput?null:showtimePlan({...details,when:input.value})
   fallback.hidden=true
   save.hidden=!plan?.ics
   copy.disabled=!plan
   input.setAttribute('aria-invalid',String(!plan))
   status.textContent=!plan?'지금보다 늦은 날짜와 시간을 모두 입력해 주세요.':
     plan.ics?'일정 파일로 저장해요. 예매나 자동 전송은 하지 않아요.':'시간을 정하면 캘린더 파일도 받을 수 있어요.'
   return plan
 }
 input.oninput=refresh
 refresh()
 box.append(label,input,copy,save,status,fallback)
 return box
}

export function openShowtime({names,theme,week,url}){
 if(document.getElementById('showtime')||!validLineup(names)||!['film','play'].includes(theme))return
 const previous=document.activeElement
 const dialog=element('dialog','','showtime')
 dialog.setAttribute('aria-labelledby','voteStep')
 const head=element('header')
 const close=button('×','showtimeClose',()=>dialog.close())
 close.setAttribute('aria-label','투표 닫기')
 head.append(element('strong','빈자리 극장 · 가족 투표'),close)
 const main=element('div','','voteBody')
 const foot=element('footer','GenRank.com · '+week+' 기준')
 dialog.append(head,main,foot)
 dialog.onclose=()=>{
   dialog.remove()
   previous?.focus({preventScroll:true})
 }
 document.body.append(dialog)
 const counts=names.map(()=>0)
 const total=()=>counts.reduce((sum,n)=>sum+n,0)

 function step(caption,title,...content){
   const h=element('h2',title,'voteStep')
   h.tabIndex=-1
   main.replaceChildren(element('small',caption),h,...content)
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
   h.focus({preventScroll:true})
 }
 function choices(id,items,pick){
   const list=element('div','',id)
   items.forEach((name,i)=>list.append(button(name,'',()=>pick(name,i))))
   return list
 }
 function vote(){
   step((total()+1)+'번째 차례',theme==='film'?'같이 볼 영화는?':'같이 할 게임은?',
     element('p','하나를 누르면 선택이 가려져요.'),
     choices('voteChoices',names,(_,i)=>{
       counts[i]++
       pass()
     }))
 }
 function pass(){
   const next=button('다음 사람 투표하기','passVote',vote)
   const done=button('투표 마치고 결과 보기','closeVote',tally)
   step(total()+'명 투표 완료','한 표를 가렸어요',
     element('p','다음 사람에게 휴대폰을 건네주세요.'),next,
     total()>=2?done:element('p','두 명부터 결과를 볼 수 있어요.'))
 }
 function scores(){
   const list=element('ul','','voteCounts')
   names.forEach((name,i)=>{
     const item=element('li')
     item.append(element('span',name),element('b',counts[i]+'표'))
     list.append(item)
   })
   return list
 }
 function tally(){
   const top=leaders(names,counts)
   if(top.length===1)return result(top[0])
   step(total()+'명 투표 · 공동 1위','동점이에요!',scores(),
     element('p','상의해서 아래 후보 중 하나를 정해 주세요.'),
     choices('tieChoices',top,name=>result(name,true)))
 }
 function result(name,tied=false){
   step(total()+'명 투표 · '+(tied?'동점 후 함께 결정':'최다 득표'),'우리의 선택',
     element('strong',name,'voteWinner'),scores(),appointment({name,theme,url}))
 }
 vote()
}
