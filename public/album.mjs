import {cardFile,stamps} from '../src/note.mjs'
import {koreaDay} from '../src/letters.mjs'
import {dailyPair,mission} from '../src/daily.mjs'
import {encore} from '../src/encore.mjs'

const $=id=>document.getElementById(id)
const {cards,theme,active,roster}=JSON.parse($('deck').textContent)
const sizes={film:roster.film.length,play:roster.play.length}
const ledger='jjakkung-pairs'
const historyKey='jjakkung-note-days'
const albumKey='jjakkung-stamps-'+theme
const dayNow=()=>koreaDay(Date.now())
const dateText=day=>new Date(day*86400000).toISOString().slice(0,10)
const designs=['연필','지우개','꽃','물감','별','공책','편지']
const symbol=day=>$('stampArt').content.children[day%7].cloneNode(true)
const memory=new Map()
let available=true,renderedDay

function fallback(){
 available=false
 $('storageTip').textContent='저장 공간을 쓸 수 없어요. 페이지를 떠나면 새 기록이 사라질 수 있어요.'
}
function load(key){
 if(!available)return memory.get(key)||[]
 try{
   const records=JSON.parse(localStorage.getItem(key))
   const list=Array.isArray(records)?records:[]
   memory.set(key,list)
   return list
 }catch(err){
   if(!(err instanceof SyntaxError))fallback()
   return []
 }
}
function save(key,value){
 memory.set(key,value)
 try{localStorage.setItem(key,JSON.stringify(value))}catch{fallback()}
}

function blanks(mark){
 const names=load(albumKey)
 const done=new Set(cards.filter(c=>names.includes(c.name)).map(c=>c.name))
 if(mark){
   done.add(cards[active].name)
   save(albumKey,[...done])
 }
 $('progress').textContent=done.size===cards.length?'전부 봉인했어요!':(theme==='film'?'한국 영화':'보드게임')+' 봉인 '+done.size+' / '+cards.length+'장'
 const next=cards.map((_,i)=>(active+i+1)%cards.length).find(i=>!done.has(cards[i].name))
 $('nextBlank').hidden=next===undefined||next===active
 $('nextBlank').textContent='빈 카드로 →'
 $('nextBlank').href=cardFile(theme,next)
}

function drawWeek(week,progress){
 $('streak').textContent=progress.streak+'일 연속'
 $('dates').replaceChildren(...week.map(({day,film,play},i)=>{
   const stamp=document.createElement('span')
   const date=dateText(day)
   const complete=film&&play
   stamp.textContent=date.slice(-2)
   stamp.classList.toggle('stamped',progress.week[i])
   stamp.classList.toggle('earned',complete)
   if(complete)stamp.append(symbol(day))
   stamp.setAttribute('aria-label',date+(complete?' '+designs[day%7]+' 우표':progress.week[i]?' 쪽지 봉인':' 미완료'))
   return stamp
 }))
}

function lastNight(day){
 const box=$('encore')
 box.hidden=true
 if(active!==0||location.hash)return
 try{
   if(localStorage.getItem('reel-done')===String(day))return
   const round=encore(JSON.parse(localStorage.getItem('reel-'+(day-1)%2)),roster,day)
   if(!round)return
   const heading=document.createElement('h2'),strip=document.createElement('p')
   const choices=document.createElement('div'),feedback=document.createElement('span')
   const [first,answer,last]=round.titles
   heading.textContent='어제 두 번째로 맞힌 제목은?'
   strip.textContent=first+'  /  ？  /  '+last
   feedback.setAttribute('role','status')
   for(const name of round.options){
     const b=document.createElement('button')
     b.textContent=name
     b.onclick=()=>{
       if(day!==dayNow()){diary();return}
       if(name!==answer){b.disabled=true;feedback.textContent='다시 떠올려 봐요.';return}
       strip.textContent=round.titles.join('  /  ')
       feedback.textContent='맞았어요! 어제의 두 번째 카드로 새 판을 열어 보세요.'
       const start=document.createElement('a')
       start.href=cardFile(round.theme,roster[round.theme].indexOf(answer))+'#cardSpace'
       start.textContent=answer+' 쪽지 쓰기 →'
       choices.replaceChildren(start)
       try{localStorage.setItem('reel-done',String(day))}catch{}
     }
     choices.append(b)
   }
   box.replaceChildren(heading,strip,choices,feedback)
   box.hidden=false
 }catch{}
}

export function diary(mark=false){
 const day=dayNow()
 if(renderedDay!==day)lastNight(day)
 renderedDay=day
 if($('mail')){
   let solved=false
   try{solved=localStorage.getItem('jjakkung-inbox')===String(day)}catch{}
   $('mail').textContent=solved?'오늘 쪽지 복습':'온 쪽지 풀기'
   $('mail').classList.toggle('solved',solved)
 }
 const pair=dailyPair(day,sizes)
 const earned=mark&&pair[theme]===active
 const result=mission(load(ledger),day,earned?theme:'')
 const days=load(historyKey)
 const progress=stamps(mark?[...days,day]:days,day)
 if(mark){
   save(historyKey,progress.days)
   if(earned)save(ledger,result.days)
 }
 blanks(mark)
 const today=result.week[6]
 for(const kind of ['film','play']){
   const task=$(kind+'Task')
   task.href=cardFile(kind,pair[kind])
   task.querySelector('b').textContent=roster[kind][pair[kind]]
   task.querySelector('strong').textContent=today[kind]?'완료':'쓰기 →'
   task.classList.toggle('written',today[kind])
   task.onclick=e=>{
     if(kind!==theme||pair[kind]!==active)return
     e.preventDefault()
     $('cardSpace').scrollIntoView({block:'center'})
     $('hint').focus({preventScroll:true})
   }
 }
 $('todayButton').textContent=result.complete?'우표 받기':'오늘의 두 장 '+result.count+'/2'
 $('nextStep').hidden=$('sealActions').hidden||pair[theme]!==active||!today[theme]
 $('nextStep').textContent=result.complete?'오늘의 우표 받기 ↓':'오늘의 남은 한 장 보기 ↓'
 $('pairCount').textContent=result.count+' / 2'
 $('pairRun').textContent=result.streak?'우표 '+result.streak+'일 연속':'최근 7일'
 $('pairTip').textContent=result.complete?'두 장 모두 봉인했어요. '+designs[day%7]+' 우표를 받았어요.':
   result.count?'한 장만 더 봉인하면 오늘의 우표를 받아요.':'영화와 보드게임 한 장씩 봉인해 우표를 모으세요.'
 $('tomorrow').textContent='내일은 '+designs[(day+1)%7]+' 우표'
 $('downloadStamp').hidden=!result.complete
 drawWeek(result.week,progress)
}

async function download(){
 const day=dayNow()
 if(day!==renderedDay){diary();return}
 const pair=dailyPair(day,sizes)
 const canvas=document.createElement('canvas')
 canvas.width=720
 canvas.height=880
 const ctx=canvas.getContext('2d')
 const green='#005644',cream='#fff8e6'
 const put=(label,y,size,color=green)=>{
   ctx.fillStyle=color
   ctx.font='bold '+size+'px "Malgun Gothic",sans-serif'
   ctx.textAlign='center'
   ctx.fillText(label,360,y,595)
 }
 ctx.fillStyle=cream
 ctx.fillRect(0,0,720,880)
 ctx.strokeStyle=green
 ctx.lineWidth=7
 ctx.strokeRect(36,36,648,808)
 ctx.fillStyle='#ffda69'
 ctx.fillRect(60,140,600,488)
 const sticker=symbol(day)
 sticker.setAttribute('width','460')
 sticker.setAttribute('height','399')
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(sticker))
 await img.decode()
 ctx.drawImage(img,130,175,460,399)
 put('짝꿍문구   /   '+dateText(day).replaceAll('-','.'),105,38)
 put(roster.film[pair.film]+'   ×   '+roster.play[pair.play],714,45)
 put('두 장 봉인 완료   ·   '+designs[day%7]+' 우표',792,34,'#b93325')
 ctx.globalCompositeOperation='destination-out'
 for(let n=20;n<880;n+=40){
   for(const [x,y] of [[0,n],[720,n],...(n<720?[[n,0],[n,880]]:[])]){
     ctx.beginPath()
     ctx.arc(x,y,11,0,2*Math.PI)
     ctx.fill()
   }
 }
 const a=document.createElement('a')
 a.href=canvas.toDataURL('image/png')
 a.download='짝꿍문구-'+dateText(day)+'.png'
 a.click()
}
$('downloadStamp').onclick=()=>download().catch(()=>{$('storageTip').textContent='우표 파일을 만들지 못했어요. 다시 시도해 주세요.'})
$('todayButton').onclick=()=>{
 $('mission').focus({preventScroll:true})
 $('mission').scrollIntoView({block:'center'})
}
function schedule(){
 const now=Date.now()
 const midnight=(koreaDay(now)+1)*86400000-9*3600000
 setTimeout(()=>{diary();schedule()},midnight-now+50)
}
window.addEventListener('pageshow',()=>diary())
window.addEventListener('storage',()=>diary())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)diary()})
diary()
schedule()
