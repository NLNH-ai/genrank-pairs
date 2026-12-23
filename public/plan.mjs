import {decide,invitation} from '../src/plan.mjs'
import {cardFile} from '../src/note.mjs'

const $=id=>document.getElementById(id)

function chart(cards,frames,winner,count){
 const heading=document.createElement('b')
 heading.textContent='이번 주 AI 답변 '+count+'개에서 이름이 나온 횟수'
 const rows=frames.map(i=>{
   const row=document.createElement('div')
   if(i===winner)row.className='chosen'
   const bar=document.createElement('span')
   const ink=document.createElement('b')
   ink.style.width=100*cards[i].total/count+'%'
   bar.append(ink)
   const value=document.createElement('strong')
   value.textContent=cards[i].total+'개'
   row.append(cards[i].name,bar,value)
   return row
 })
 $('distribution').replaceChildren(heading,...rows)
}

// Two people use one phone. Neither choice is added to the URL or storage.
export function offerPlan({cards,count},theme,frames,words){
 const movie=theme==='film'
 const plan=$('plan')
 plan.hidden=false
 plan.textContent=movie?'둘이 볼 한 편 고르기':'둘이 할 게임 고르기'

 function step(title,description){
   $('ballot').querySelector('.path')?.remove()
   $('step').textContent=title
   $('how').textContent=description
   $('veto').replaceChildren()
   $('handoff').hidden=$('decision').hidden=true
   $('step').focus({preventScroll:true})
   window.scrollTo(0,0)
 }
 function pick(first){
   const leading=first===undefined
   step(leading?'첫 번째 사람 차례':'두 번째 사람 차례',
     (movie?'오늘은 안 볼 영화':'오늘은 안 할 게임')+' 하나를 빼세요. '+(leading?'둘이 남긴 작품으로 약속을 잡아요.':'같은 걸 빼면 AI 답변에 덜 나온 쪽을 골라요.'))
   if(words){
     const path=document.createElement('p')
     path.className='path'
     path.textContent='예시 힌트로 이은 세 편 · '+cards[frames[0]].name+
       words.map((word,i)=>' → ‘'+word+'’ → '+cards[frames[i+1]].name).join('')
     $('how').after(path)
   }
   for(const i of frames){
     const button=document.createElement('button')
     button.textContent=cards[i].name
     button.onclick=()=>{
       if(!leading){result(decide(cards,frames,first,i));return}
       step('선택을 가렸어요','상대에게 폰을 건네세요. 다음 사람도 세 개 중 하나를 빼요.')
       $('handoff').hidden=false
       $('handoff').onclick=()=>pick(i)
     }
     $('veto').append(button)
   }
 }
 function result(choice){
   if(!choice){step('다시 골라 주세요','기념표로 돌아가서 새로 시작해 주세요.');return}
   const {index,remaining,reason}=choice
   const title=cards[index].name
   step(movie?'둘이 볼 영화':'둘이 할 게임','')
   $('decision').hidden=false
   $('winner').textContent=title
   chart(cards,frames,index,count)
   const counts=remaining.map(i=>cards[i].name+' '+cards[i].total+'개').join(', ')
   $('why').textContent=reason==='only'?'서로 다른 작품을 하나씩 빼고 둘 다 남긴 유일한 선택이에요.':
     '같은 작품을 뺐어요. 남은 건 '+counts+'. '+
     (reason==='rare'?'둘 중 덜 나온 쪽을 골랐어요.':'같은 수라 먼저 맞힌 쪽을 골랐어요.')
   $('when').value=''
   const update=()=>{
     const when=$('when').value
     const text=invitation(theme,title,when)
     const ok=text&&!$('when').validity.badInput&&(!when||Date.parse(when+':00+09:00')>Date.now())
     $('invitation').textContent=ok?text:'앞으로 만날 시간을 고르거나 비워 두세요.'
     $('inviteCopy').disabled=!ok
     $('manualInvite').hidden=true
     $('copied').textContent=''
     return ok?text:null
   }
   $('when').oninput=update
   update()
   $('inviteCopy').onclick=async()=>{
     const text=update()
     if(!text)return
     try{
       await navigator.clipboard.writeText(text)
       $('copied').textContent='복사했어요. 대화방에 붙여 넣어 보내세요.'
     }catch{
       $('manualInvite').hidden=false
       $('manualInvite').value=text
       $('manualInvite').select()
       $('copied').textContent='선택된 문구를 직접 복사해 주세요.'
     }
   }
 }
 plan.onclick=()=>{
   $('opened').hidden=true
   $('ballot').hidden=false
   pick()
 }
 $('leavePlan').onclick=()=>{
   $('ballot').hidden=true
   $('opened').hidden=false
   plan.focus()
 }
 $('replayPlan').onclick=()=>pick()
 if(words){
   $('leavePlan').textContent='쪽지 쓰러 가기'
   $('leavePlan').onclick=()=>location.assign(cardFile(theme,frames[0]))
   plan.onclick()
 }
}
