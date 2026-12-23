import {collection} from '../src/family.mjs'
import {title,compareBallots,saturday} from '../src/blind.mjs'
import {witnesses} from '../src/consensus.mjs'
import {showtimePlan} from '../src/showtime.mjs'

const get=id=>document.getElementById(id)
const data=JSON.parse(get('show').textContent)
const store=collection()
const positions=['첫','두','세','네','다섯','여섯']
const clips=[...get('choices').children]
const tag=(type,text,style)=>{
 const e=document.createElement(type)
 if(text!=null)e.textContent=text
 if(style)e.className=style
 return e
}
const text=(id,value)=>get(id).textContent=value
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on))
const short=s=>s.slice(5).replace('-','/')
let ballots=[],selection=[],movie=null,demo=false

function show(id){
 document.body.dataset.screen=id
 for(const page of ['ballot','handover','result','receipt'])get(page).hidden=id!==page
 get('restart').hidden=id==='ballot'&&!ballots.length
 get('proof').open=false
 get('loss').hidden=true
 get('boundary').hidden=true
 get('broaden').setAttribute('aria-expanded','false')
 for(const item of get('exclude').children)pressed(item,false)
 text('counter',data.analysis.hit+' / '+data.analysis.pairs+'쌍 · 응답 6개 모두 포함')
 get(id).focus({preventScroll:true})
 window.scrollTo({top:0,behavior:'instant'})
}

function refresh(){
 for(const clip of clips)pressed(clip,selection.includes(clip.dataset.film))
 const custom=selection.filter(name=>!clips.some(c=>c.dataset.film===name))
 get('written').replaceChildren(...custom.map(name=>{
   const b=tag('button',name+'  ×')
   b.onclick=()=>toggle(name)
   return b
 }))
 text('count',selection.length+' / 3편')
 text('seal',selection.length?selection.length+'편 고르고 가리기':'내 선택 가리기')
 get('seal').disabled=!selection.length
 get('example').hidden=!!(ballots.length||selection.length)
 get('experiment').hidden=get('example').hidden
 if(get('example').hidden)get('tryPair').hidden=true
 text('notice','')
}

function toggle(name){
 if(selection.includes(name))selection=selection.filter(n=>n!==name)
 else if(selection.length===3){text('notice','세 편까지 골라요. 바꿀 영화를 한 번 더 누르세요.');return false}
 else selection.push(name)
 refresh()
 return true
}

function ballot(picks=[]){
 text('turn',positions[ballots.length]+' 번째 사람')
 selection=picks
 get('entry').value=''
 get('custom').open=false
 refresh()
 show('ballot')
}

function handover(){
 ballots.push([...selection])
 selection=[]
 get('entry').value=''
 get('custom').open=false
 refresh()
 const n=ballots.length
 text('number',n)
 text('sealed',n+'명의 선택을 가렸어요')
 text('nextTurn',n===6?'모두 모여 결과를 열어 보세요.':n===1?'휴대폰을 다음 사람에게 건네세요.':'다 같이 열어 보거나 한 명 더 참여하세요.')
 get('pass').hidden=n===6
 get('pass').className=n===1?'cta':''
 text('reveal',n===1?'혼자 AI 추천과 비교하기':'우리 '+n+'명과 AI 추천 비교하기')
 get('reveal').className=n===1?'minor':'cta'
 show('handover')
}

function explain(report,i){
 const {kind,names,shared,covered}=report.seats[i]
 const picked=report.films.filter(t=>names.includes(t.name))
 const box=get('explain')
 box.className=kind
 for(const [j,b] of [...get('strip').children].entries())pressed(b,i===j)
 const label=kind==='together'?(report.people===1?'내가 고른 한 편':'모두 같은 영화에 찬성'):
   kind==='split'?'서로 다른 영화에 투표했어요':covered+'명만 고른 영화가 있어요'
 box.replaceChildren(tag('strong',(i+1)+'번 답변 · '+(!names.length?'고른 영화가 없어요':label)))
 if(shared.length)box.append(tag('p',shared.join(' · ')+(report.people===1?'':'  ─  '+report.people+'명 모두 선택')))
 else if(picked.length)box.append(tag('p',picked.map(t=>t.name+' '+t.votes+'표').join('  /  ')))
 else box.append(tag('p','다른 번호를 눌러 고른 영화가 나오는지 확인하세요.'))
}

function table(headers,rows){
 const el=tag('table')
 const head=el.createTHead().insertRow()
 for(const label of headers)head.append(tag('th',label))
 const body=el.createTBody()
 for(const list of rows){
   const row=body.insertRow()
   list.forEach((v,i)=>row.append(tag(i?'td':'th',v)))
 }
 return el
}

function inspect(report){
 const {people,films,top,joint,seats,reachable,together,split,history}=report
 const solo=people===1
 text('people',demo?'두 사람 예시':people+'명 투표')
 text('verdict',solo?'내가 고른 영화':joint.length?'우리가 함께 고른 영화':'겹치는 선택이 없어요')
 text('headline',joint.length?joint.map(t=>t.name).join(' · '):'각자 다른 한 편')
 const first=tag('strong',reachable+'개'),last=tag('strong',together+'개')
 if(solo)text('difference','AI 답변 6개 중 '+reachable+'개에 내 선택이 나왔어요.')
 else get('difference').replaceChildren(tag('span','각자 고른 영화가 한 편 이상'),first,tag('span','그중 만장일치 영화도 있는 답변'),last)
 const labels={miss:'일부',together:solo?'선택':'같이',split:'각자'}
 get('strip').replaceChildren(...seats.map((s,i)=>{
   const b=tag('button',null,s.kind)
   b.id='answer'+(i+1)
   b.append(tag('b',i+1),tag('span',s.covered?labels[s.kind]:'없음'))
   b.onclick=()=>explain(report,i)
   return b
 }))
 const firstInteresting=seats.findIndex(s=>s.kind===(split?'split':'together'))
 explain(report,Math.max(firstInteresting,0))
 const count=top.filter(t=>t.votes===people).length
 const best=joint[0]
 const line=tag('strong',top.length+'편 중 '+(solo?'내 선택 ':'만장일치 ')+count+'편')
 const leaders=top.map(t=>t.name).join(' · ')
 const detail=best?(best.rank?best.name+'  ·  '+best.count+'/6회, '+(films.filter(t=>t.rank===best.rank).length>1?'공동 ':'')+best.rank+'위':
   best.name+'  ·  0/6회, 같은 제목으로 추출되지 않았어요.'):'최다 득표작도 전원 동의까지 '+(people-films[0].votes)+'명이 더 필요해요.'
 get('ranking').replaceChildren(tag('small','AI 답변에 가장 자주 나온 '+leaders),line,tag('p',detail))
 get('ledger').open=false
 const list=films.filter(t=>t.votes||t.rank===1)
 get('table').replaceChildren(table(['제목','선택','등장','순위'],list.map(t=>[t.name,t.votes+'표',t.count+'/6',t.rank?t.rank+'위':'—'])),
   tag('p','투표한 영화와 등장 횟수 1위만 표시해요. 같은 횟수는 같은 순위예요. 0회는 추출된 제목과 일치하지 않은 경우예요.'))
 get('historyTable').hidden=true
 get('comparison').setAttribute('aria-expanded','false')
 const rows=[...history].reverse().concat({...report,week:data.week})
 get('historyTable').replaceChildren(table(solo?['시작 주','내 선택이 있는 답변']:['시작 주','각자 한 편 이상','그중 공통작'],
   rows.map(t=>solo?[short(t.week),t.reachable+'/6']:[short(t.week),t.reachable+'/6',t.together+'/6'])),
   tag('p','방금 고른 제목을 세 주의 답변에 똑같이 대입했어요. 매주 답변 여섯 개씩 비교합니다.'))
}

function decide(report){
 const {joint,films,people}=report
 const options=films.filter(t=>t.votes===films[0].votes)
 const unanimous=joint.length>0
 const commit=get('chooseMovie')
 const buttons=options.map(item=>{
   const b=tag('button',item.name+' · '+item.votes+'/'+people+'명')
   b.onclick=()=>choose(item)
   return b
 })
 function choose(item){
   movie=item
   buttons.forEach((b,i)=>pressed(b,options[i]===item))
   commit.disabled=!item
   commit.textContent=demo?'우리 가족도 투표하기':!item?'한 편을 먼저 정해 주세요':
     (unanimous?item.name+' 저장하고 약속 잡기':'다 같이 의논했어요 · '+item.name+' 저장')
 }
 get('leaders').replaceChildren(...buttons)
 get('leaders').hidden=options.length===1||demo
 text('prompt',demo?'예시 투표는 기록에 남지 않아요':unanimous?
   (options.length>1?'같이 고른 영화 중 한 편을 정하세요':'오늘 볼 한 편을 정할까요?'):'만장일치는 없어요. 최다 득표작을 함께 의논해 주세요.')
 get('saveHint').hidden=demo
 choose(options.length===1?options[0]:null)
 if(demo){commit.disabled=false;commit.textContent='우리 가족도 투표하기'}
}

function reveal(){
 const report=compareBallots(data,ballots)
 ballots=[]
 inspect(report)
 decide(report)
 show('result')
 get('experiment').hidden=false
}

function finish(){
 if(demo){restart();return}
 if(!movie)return
 const {name,count}=movie
 const saved=store.save({id:'family',week:data.week,name,names:[name],count})
 text('winner',name)
 text('status',saved?'이 기기에 저장했어요. 다음 주의 추천 횟수와 비교할 수 있어요.':'저장하지 못했어요. 달력 파일과 약속 문구는 사용할 수 있어요.')
 get('records').hidden=!saved
 get('when').value=saturday()
 text('message','')
 get('manual').hidden=true
 show('receipt')
}

function plan(){
 const when=get('when').value
 const event=when&&showtimePlan({theme:'film',name:movie.name,when,url:''})
 if(!event)text('message','한국 시간으로 지금보다 뒤의 날짜와 시간을 골라 주세요.')
 return event
}

function download(){
 const event=plan()
 if(!event)return
 try{
   const a=tag('a')
   a.href=URL.createObjectURL(new Blob([event.ics],{type:'text/calendar;charset=utf-8'}))
   a.download='함께볼영화.ics'
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   a.click()
   text('message','받은 파일을 달력 앱에서 열어 추가해 주세요.')
 }catch{text('message','파일을 만들지 못했어요. 약속 문구를 복사해 주세요.')}
}

async function copy(){
 const event=plan()
 if(!event)return
 try{
   await navigator.clipboard.writeText(event.text)
   text('message','약속 문구를 복사했어요.')
 }catch{
   const field=get('manual')
   field.hidden=false
   field.value=event.text
   field.select()
   text('message','선택한 문구를 복사해 주세요.')
 }
}

function restart(){
 ballots=[]
 movie=null
 demo=false
 for(const id of ['winner','headline','strip','ranking','leaders','table','explain','historyTable','difference','chooseMovie'])get(id).replaceChildren()
 get('manual').value=''
 get('when').value=''
 ballot()
}

function start(){
 for(const b of clips)b.onclick=()=>toggle(b.dataset.film)
 get('writeFilm').onsubmit=e=>{
   e.preventDefault()
   const name=title(get('entry').value)
   if(!name||selection.includes(name)){text('notice',name?'이미 선택한 영화예요.':'영화 제목을 다시 확인해 주세요.');return}
   if(toggle(name)){
     get('entry').value=''
     get('custom').open=false
     get('seal').focus({preventScroll:true})
   }
 }
 get('seal').onclick=handover
 get('undo').onclick=()=>{ballots.pop();ballot()}
 get('pass').onclick=()=>ballot()
 get('reveal').onclick=reveal
 get('chooseMovie').onclick=finish
 get('calendar').onclick=download
 get('invite').onclick=copy
 get('when').oninput=()=>{text('message','');get('manual').hidden=true}
 get('restart').onclick=restart
 get('comparison').onclick=()=>{
   const panel=get('historyTable')
   panel.hidden=!panel.hidden
   get('comparison').setAttribute('aria-expanded',String(!panel.hidden))
   if(!panel.hidden)panel.scrollIntoView({block:'nearest'})
 }
 get('experiment').onclick=()=>{
   get('proof').open=true
   get('proof').querySelector('summary').focus({preventScroll:true})
   get('proof').scrollIntoView({block:'start'})
 }
 get('broaden').onclick=()=>{
   const view=get('boundary')
   view.hidden=!view.hidden
   get('broaden').setAttribute('aria-expanded',String(!view.hidden))
   if(!view.hidden)view.scrollIntoView({block:'nearest'})
 }
 const {without,pairs,hit}=data.analysis
 const exclude=[...get('exclude').children]
 exclude.forEach((b,i)=>b.onclick=()=>{
   const on=b.getAttribute('aria-pressed')!=='true'
   exclude.forEach(item=>pressed(item,on&&item===b))
   text('counter',(on?without[i]:hit)+' / '+pairs+'쌍 · '+(on?i+1+'번 제외':'응답 6개 모두 포함'))
   get('loss').hidden=!on||hit===without[i]
   if(get('loss').hidden)return
   const lost=witnesses(data.level.items,i)
   let index=0
   function witness(){
     const [first,second]=lost[index].ballots
     get('pair').replaceChildren(tag('b',(i+1)+'번에만 함께 나온 조합 '+(index+1)+' / '+lost.length),
       tag('div','첫째  ·  '+first.join(' / ')),tag('div','둘째  ·  '+second.join(' / ')))
   }
   get('another').hidden=lost.length<2
   get('another').onclick=()=>{index=(index+1)%lost.length;witness()}
   get('tryPair').hidden=!!(ballots.length||selection.length||movie)
   get('tryPair').onclick=()=>{
     if(ballots.length||selection.length||movie)return
     demo=true
     ballots=lost[index].ballots
     reveal()
   }
   witness()
 })
 get('example').onclick=()=>{
   const names=data.level.items.map(t=>t.name)
   const sample=['극한직업','국제시장','담보'].every(t=>names.includes(t))?['극한직업','국제시장','담보']:[names[0],names[1],names.at(-1)]
   demo=true
   ballots=[[sample[0],sample[2]],[sample[1],sample[2]]]
   reveal()
 }
 if(store.read().some(t=>t.id==='family')){
   get('shelfLink').className='saved'
   get('shelfLink').hidden=false
   get('theaterLink').hidden=true
 }
}

const {search,hash}=location
if(search.includes('mode=focus')||/^#(detective|lab|cardSpace|write|ban|deck|inbox|today|relay|rules|album)/.test(hash))
 location.replace('film-card-0.html'+search+hash)
else if(/^#(week=|familyShelf|play)/.test(hash))location.replace('theater.html'+search+hash)
else start()
