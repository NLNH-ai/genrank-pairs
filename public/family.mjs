import {collection,follow,sameChoice,validTable} from '../src/family.mjs'
import {reminder} from '../src/showtime.mjs'
import {score} from '../src/matinee.mjs'

const md=s=>s.slice(5).replace('-','/')
const get=id=>document.getElementById(id)
function make(tag,text,id){
 const el=document.createElement(tag)
 if(id)el.id=id
 if(text)el.textContent=text
 return el
}
function button(label,id,action){
 const b=make('button',label,id)
 b.type='button'
 b.onclick=action
 return b
}
function meter(week,count,id){
 const area=make('div')
 area.className='meter'
 area.append(make('small',md(week)+' 주'),make('strong',count==null?'대기':count+'/6',id))
 const strip=make('span')
 strip.setAttribute('aria-hidden','true')
 for(let i=0;i<6;i++)strip.append(make('i',i<count?'●':'○'))
 area.append(strip)
 return area
}

function calendarFile(data,message){
 try{
   const a=make('a')
   a.download='가족영화-추천확인.ics'
   a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}))
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   a.click()
   message.textContent='파일을 달력 앱에서 열어 추가해 주세요.'
 }catch{message.textContent='일정 파일을 만들지 못했어요.'}
}

// Always retrieve the same public file. A movie, its selection and the vote never leave the browser.
export function setupFamily({week,level,weekly,back,previous},apply){
 const store=collection(),shelf=get('familyShelf')
 let feed={version:1,weeks:weekly},selected=null,expanded=false,failed=false,loading=false
 const home=()=>level.id==='family'?'index.html':back
 const currentOnly=()=>store.read().filter(t=>t.id===level.id)
 function show(){
   if(previous){location.assign(home()+'#familyShelf');return}
   shelf.focus({preventScroll:true})
   shelf.scrollIntoView({block:'start'})
 }
 function onWinner(name,names){
   const count=level.items.find(t=>t.name===name)?.count
   if(!store.save({week,id:level.id,name,names,count}))return '저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'
   selected=null
   expanded=false
   render()
   return previous?'이 기기에 저장했어요. 다음 주와 비교해 보세요.':'이 기기에 저장했어요. 다음 주에 추천 변화를 확인하세요.'
 }
 function fresh(list){
   const el=get('fresh')
   el.hidden=true
   el.replaceChildren()
   const newest=feed.weeks.filter(w=>w.week>week&&/^\d{4}-\d\d-\d\d$/.test(w.week)&&validTable(w.counts?.[level.id]))
     .sort((a,b)=>b.week.localeCompare(a.week))[0]
   if(!newest||previous)return
   const unseen=Object.entries(newest.counts[level.id]).filter(([s,n])=>n>=2&&!list.some(t=>t.name===s&&(t.watched||t.week===newest.week)))
     .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko')).slice(0,3)
   if(!unseen.length)return
   el.hidden=false
   const details=make('details')
   details.append(make('summary',md(newest.week)+' 주 새 추천이 왔어요'))
   details.append(make('p','GenRank.com 답변 6개 중 등장 횟수예요. 본 영화와 이미 고른 후보를 뺐어요. 다음 주와 비교할 한 편을 눌러 저장하세요.'))
   const msg=make('p')
   for(const [name,count] of unseen){
     details.append(button(name+' · '+count+'회  ＋','',()=>{
       if(!store.save({id:level.id,week:newest.week,name,names:[name],count})){msg.textContent='저장하지 못했어요.';return}
       selected=null
       render()
       show()
     }))
   }
   details.append(msg)
   el.append(details)
 }
 function render(){
   const list=currentOnly(),record=list.find(t=>selected&&sameChoice(t,selected))||list[0]
   fresh(list)
   shelf.hidden=!record||previous
   shelf.replaceChildren()
   if(shelf.hidden)return
   const report=follow(record,feed,list)
   const {target,after,latest,picks}=report
   const main=make('div',null,'admit'),info=make('div',null,'selection')
   const title=make('h2',record.name)
   const tag=make('span',level.title+'  /  우리 가족의 선택')
   const watched=button(record.watched?'✓ 봤어요':'본 영화로 표시','watched',()=>{
     if(store.watch(record)){render();get('watched').focus({preventScroll:true})}
     else message.textContent='관람 표시를 저장하지 못했어요.'
   })
   watched.setAttribute('aria-pressed',String(record.watched))
   info.append(tag,title,watched)
   const meters=make('div',null,'meters')
   meters.append(meter(record.week,record.count,'changeBefore'),make('span','→'),meter(target,after,'changeAfter'))
   main.append(info,meters)
   const body=make('div',null,'admitBody')
   const diff=after-record.count
   const summary=after==null?make('p',md(target)+' 시작 주 · '+(latest?'해당 주 비교 자료가 없어요.':failed?'새 자료를 확인하지 못했어요.':'새 측정 결과를 기다리고 있어요.'),'waiting'):
     make('p','답변 6개 중 이 영화가 나온 횟수가 '+(diff===0?'그대로예요.':Math.abs(diff)+'회 '+(diff>0?'늘었어요.':'줄었어요.')))
   body.append(summary)
   if(latest&&latest.week!==target)body.append(make('p','가장 최근 '+md(latest.week)+' 주에는 '+latest.count+'/6회 등장했어요.'))
   const message=make('p','','familyNote')
   message.setAttribute('role','status')
   const sourceUrl=document.querySelector('link[rel="canonical"]').href
   const remind=reminder(target,new URL(home()+'#familyShelf',sourceUrl).href)
   if(remind&&after==null&&!latest){
     const date=md(new Date(Date.parse(target)+259200000).toISOString().slice(0,10))
     body.append(button(date+' 19:30 한국 시간 · 확인 일정 받기','remind',()=>calendarFile(remind,message)))
   }
   if(failed)body.append(button('다시 확인','retryFamily',update))
   const indices=record.names.map(name=>level.items.findIndex(t=>t.name===name)).filter(i=>i>=0)
   if(indices.length&&record.names.length===level.limit){
     const count=score(indices.map(i=>level.items[i])).filled
     const label=indices.length!==level.limit?'남아 있는 '+indices.length+'편으로 도전':week===record.week?'이 조합 다시 열기':md(week)+' 주에 다시 맞추기'
     body.append(button(label+'  ·  '+count+'/6 →','restoreCast',()=>apply(indices)))
   }
   const tools=make('div',null,'historyTools')
   const more=button('기록 '+list.length+'건 '+(expanded?'접기 −':'보기 ＋'),'historyToggle',()=>{
     expanded=!expanded
     render()
     get('historyToggle').focus({preventScroll:true})
   })
   more.setAttribute('aria-expanded',String(expanded))
   const erase=button('이 기록 삭제','forgetFilm',()=>{
     const ask=make('div','','forgetAsk')
     ask.append(make('span',record.name+' 기록을 지울까요?'),
       button('취소','keepRecord',()=>{ask.replaceWith(erase);erase.focus()}),
       button('삭제','confirmForget',()=>{
         if(!store.remove(record)){message.textContent='기록을 지우지 못했어요.';return}
         selected=null
         render()
         ;(shelf.hidden?get('genre'):get('historyToggle')).focus({preventScroll:true})
       }))
     erase.replaceWith(ask)
     get('keepRecord').focus({preventScroll:true})
   })
   tools.append(more,erase)
   body.append(message,tools)
   shelf.append(main,body)
   if(expanded){
     const past=make('section','','library')
     past.append(make('h3','이 기기의 '+level.title+' 기록'))
     for(const entry of list){
       const b=button(entry.week.slice(2).replaceAll('-','.')+'   '+entry.name+(entry.watched?'   ✓ 관람':''),'',()=>{
         selected=entry;expanded=false;render();show()
       })
       b.setAttribute('aria-pressed',String(sameChoice(record,entry)))
       past.append(b)
     }
     past.append(make('small','이 브라우저에 최근 24건까지 저장해요. 기록을 지우면 다음 주 비교도 사라져요.'))
     shelf.append(past)
   }
   if(picks.length&&latest.week===week){
     const more=make('details','','nextPicks')
     more.append(make('summary',md(latest.week)+' 주 다른 후보 '+picks.length+'편'))
     more.append(make('p','선택한 영화와 본 영화를 빼고, 두 번 이상 나온 영화를 횟수 순으로 골랐어요. 누르면 다음 비교에 저장돼요.'))
     for(const [name,count] of picks)more.append(button(name+' · '+count+'회   ＋','',()=>{
       if(!store.save({week:latest.week,name,names:[name],id:record.id,count})){message.textContent='저장하지 못했어요.';return}
       selected=null;render();show()
     }))
     shelf.append(more)
   }
   const source=make('a','GenRank.com · 같은 질문의 주별 답변 비교 ↗')
   source.href='https://www.genrank.com/ko-kr/q/'+level.slug
   shelf.append(source)
 }
 async function update(){
   if(loading||previous||location.protocol==='file:')return
   loading=true
   const ctrl=new AbortController()
   const timer=setTimeout(()=>ctrl.abort(),7000)
   try{
     const response=await fetch('weekly.txt',{cache:'no-store',signal:ctrl.signal})
     if(!response.ok)throw Error()
     const remote=await response.json()
     if(remote?.version!==1||!Array.isArray(remote.weeks)||!remote.weeks.some(w=>validTable(w?.counts?.[level.id])))throw Error()
     const rows=new Map(weekly.map(w=>[w.week,w]))
     for(const w of remote.weeks)if(validTable(w?.counts?.[level.id]))rows.set(w.week,w)
     const next={version:1,weeks:[...rows.values()]}
     if(failed||JSON.stringify(feed)!==JSON.stringify(next)){
       feed=next
       failed=false
       render()
     }
   }catch{failed=true;render()}
   finally{loading=false;clearTimeout(timer)}
 }
 window.addEventListener('storage',()=>{render();update()})
 window.addEventListener('pageshow',e=>{if(e.persisted){render();update()}})
 window.addEventListener('online',update)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
 render()
 update()
 return {onWinner,onReturn:()=>{if(previous||!shelf.hidden)show();update()}}
}
