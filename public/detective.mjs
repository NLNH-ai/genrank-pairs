import {investigate,guesses} from '../src/detective.mjs'
import {cardFile} from '../src/note.mjs'
import {categories} from '../src/api.mjs'

function node(tag,text,cls=''){
 const n=document.createElement(tag)
 n.className=cls
 n.textContent=text
 return n
}

function strip(combo,mode,path){
 const focus=mode==='focus'
 const row=node('div','','det-row')
 const dots=node('div','','det-dots')
 dots.setAttribute('aria-hidden','true')
 for(let i=0;i<combo.flagged;i++)dots.append(node('i','',i<combo.hits?'det-hit':''))
 const title=node('b',focus?'구별':'기본')
 title.append(node('span',combo.words.join(' · ')))
 const link=node('a',(focus?'구별':'기본')+' 조합으로 출제 →','det-'+mode)
 link.href=path+(focus?'?mode=focus':'')+'#cardSpace'
 row.append(title,dots,node('strong',combo.hits+' / '+combo.flagged+'개'),link)
 return row
}

function method(cases,theme,full){
 const details=node('details','')
 const study=cases.filter(c=>c.basic.hits===c.total)
 details.append(node('summary',full?'어떻게 셌나요? · '+full+'장 검산하기':'어떻게 셌나요?'),
   node('p','이름 표시는 GenRank가 추출한 목록을 기준으로 해요. 본문에 이름이 있어도 목록에서 빠질 수 있어요. 단어는 답변 전체에서 찾고 여러 번 나와도 한 번만 세요.'))
 if(full){
   details.append(node('p','관련 답변을 모두 잡은 카드만 모았어요. 기본 금지어에 걸린 답변 중 이름이 표시된 비율이에요. 첫 문제는 구별 조합으로 바꿀 때 이 비율이 가장 많이 오른 카드예요.'))
   for(const {index,name,basic} of study){
     const item=node('a',name+' · '+basic.hits+' / '+basic.flagged)
     item.href=cardFile(theme,index)+'#cardSpace'
     details.append(item)
   }
 }
 const link=node('a','질문별 근거 보기 →')
 link.href='category-'+theme+'.html'
 details.append(link)
 return details
}

export function mountDetective({cards,theme,week}){
 const {cases,lead,full,noisy}=investigate(cards)
 const lab=document.querySelector('#lab .explore')
 if(!lead||!lab)return
 const section=node('section','','detective')
 section.id='detective'
 section.tabIndex=-1
 const jump=document.getElementById('toDetective')
 jump.hidden=false
 jump.onclick=()=>{
   section.focus({preventScroll:true})
   section.scrollIntoView({block:'start'})
 }
 const head=node('div','','det-head')
 const [label,slug]=categories[theme]
 const select=node('select','')
 select.setAttribute('aria-label','탐정 퀴즈 정답 카드 바꾸기')
 for(const c of cases)select.add(new Option(c.name,c.index,false,c===lead))
 head.append(node('small','금지어 탐정 · '+label),select)
 const question=node('h2','')
 const prompt=node('p','')
 const choices=node('div','','det-choices')
 const feedback=node('p','','det-score')
 feedback.setAttribute('role','status')
 const result=node('div','','det-result')
 const source=node('a','GenRank.com ↗')
 source.href='https://www.genrank.com/ko-kr/c/'+slug
 const caption=node('small',week+' 시작 주 · 출처 ')
 caption.append(source)
 section.append(head,question,prompt,choices,feedback,result,caption)
 lab.before(section)
 function ask(c){
   const {basic,focus,name,total,index}=c
   question.textContent='‘'+name+'’ 얘기가 맞을까?'
   prompt.replaceChildren(node('b',basic.words.join(' · ')),' 중 하나라도 쓴 AI 답변은 '+basic.flagged+'개. 그중 ‘'+name+'’ 표시가 있는 답변은 몇 개일까요?')
   choices.replaceChildren()
   feedback.textContent=''
   result.hidden=true
   for(const guess of guesses(basic)){
     const option=node('button',guess+'개')
     choices.append(option)
     option.onclick=()=>{
       const correct=guess===basic.hits
       const outside=basic.flagged-basic.hits
       feedback.textContent=(correct?'맞았어요! ':'정답은 '+basic.hits+'개! ')+'‘'+name+'’ 표시가 있는 '+total+'개 중 '+basic.hits+'개를 잡았어요. '+(outside?'표시 없는 답변도 '+outside+'개 걸렸어요.':'표시 없는 답변은 모두 피했어요.')
       for(const btn of choices.children){
         btn.classList.toggle('det-correct',btn.textContent===basic.hits+'개')
         btn.disabled=true
       }
       const path=cardFile(theme,index)
       result.replaceChildren(node('small','점 하나가 답변 한 개 · 초록색은 이름 표시 있음'),strip(basic,'basic',path))
       if(focus){
         result.append(strip(focus,'focus',path))
         if(basic.held.total)result.append(node('p','질문을 하나씩 빼고 단어를 다시 고르면? 빼 둔 답변 '+basic.held.total+'개 중 기본은 '+basic.held.hit+'개, 구별은 '+focus.held.hit+'개를 잡아요.'))
       }
       if(full)result.append(node('p','관련 답변을 모두 잡은 '+label+' 카드 '+full+'장 중 '+noisy+'장은 오히려 정답 표시가 없는 답변이 더 많이 걸렸어요.','det-fact'))
       result.append(method(cases,theme,full))
       result.hidden=false
     }
   }
 }
 select.onchange=()=>ask(cases[select.selectedIndex])
 ask(lead)
}
