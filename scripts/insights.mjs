import {tally} from '../src/deck.mjs'

function bar(label,n,total){
 return `<div class="bar"><span>${label}</span><span class="track"><b style="width:${100*n/total}%"></b></span><strong>${n} / ${total}</strong></div>`
}

export function feature(cards,filename,theme){
 const candidates=cards.filter(c=>c.covered===c.total&&tally(c).total===c.total&&c.focus)
 const pairs=candidates.flatMap(a=>candidates.filter(b=>a.total===b.total&&tally(a).hit>tally(b).hit).map(b=>[a,b]))
 const pair=pairs.sort(([a,b],[c,d])=>tally(c).hit-tally(d).hit-tally(a).hit+tally(b).hit)[0]
 const pick=[...candidates].sort((a,b)=>b.other-b.focus.other-(a.other-a.focus.other))[0]
 if(!pick)return ''
 const compare=theme==='film'&&pair
 const target=compare?pair[1]:pick
 const n=target.covered
 const headline=compare?'둘 다 '+n+'개, 검증하니 <span>'+tally(pair[0]).hit+' 대 '+tally(pair[1]).hit+'</span>':'‘'+target.name+'’에서 뺄 말은?'
 const graph=compare?pair.map(c=>bar(c.name,tally(c).hit,n)).join(''):
   bar('기본',target.other,target.otherTotal)+bar('구별',target.focus.other,target.otherTotal)
 const copy=compare?'두 영화 모두 관련 답변이 전부 금지어에 걸렸어요. 질문을 하나씩 빼고 단어를 다시 고른 뒤, 빼 둔 답변에 몇 번 걸리는지 셌어요.':
   '두 조합 모두 관련 답변 '+n+'개를 다 잡아요. 그런데 다른 답변에 걸린 횟수는 이렇게 달라요.'
 const trial=tally(target,'focus')
 const detail=compare?'다른 영화와 덜 겹치는 단어를 고르면 ‘'+target.name+'’은 '+tally(target).hit+'개에서 '+trial.hit+'개로 늘어요.':
   '대신 뺀 질문에서의 적중은 기본 '+tally(target).hit+'개, 구별 '+trial.hit+'개예요.'
 return `<aside class="feature" id="finding"><small>이번 주 발견 · ${compare?'처음 보는 질문':'다른 답변과 겹침'}</small>
 <h2>${headline}</h2><p>${copy}</p>${graph}<p>${detail}</p>
 <a href="${filename(cards.indexOf(target))}?mode=focus#cardSpace">${target.name} 구별 조합으로 쓰기 →</a></aside>`
}

export function comparison(card){
 const {folds,otherTotal,focus}=card
 const held=tally(card)
 const words=c=>c.terms.map(t=>t.word).join(' · ')
 const row=(name,c,mode)=>`<section><strong>${name}</strong> ${words(c)}
 ${otherTotal?bar('다른 답변',c.other,otherTotal):''}
 ${held.total?bar('뺀 질문',tally(card,mode).hit,held.total):''}</section>`
 return `<div class="compare"><small>‘${card.name}’ · ${card.combinations}가지 조합 분석</small>
 <h2>${focus?'어떤 금지어를 쓸까?':'다른 질문에도 통할까?'}</h2>
 <p>${focus?'두 조합 모두 이름이 나온 답변 '+card.total+'개 중 '+card.covered+'개를 잡아요. 구별 조합은 다른 답변과 덜 겹쳐요.':'같은 수의 답변을 잡으면서 다른 답변과 덜 겹치는 조합은 없었어요.'}</p>
 ${row('기본',card,'regular')}${focus?row('구별',focus,'focus'):''}
 <p>‘다른 답변’은 이 이름이 빠진 답변과 얼마나 겹치는지, ‘뺀 질문’은 금지어를 고를 때 빼 둔 질문에서도 잘 통하는지 보여 줘요.</p>
 ${held.total?`<details><summary>검증한 질문 ${folds.length} / ${card.sources.length}개 · 응답 ${held.total} / ${card.total}개</summary>
 ${folds.map(f=>'<p><a href="https://www.genrank.com/ko-kr/q/'+f.slug+'">질문 '+(card.sources.indexOf(f.slug)+1)+' ↗</a> · 기본 '+f.regular+'/'+f.total+(focus?' · 구별 '+f.focus+'/'+f.total:'')+'</p>').join('')}</details>`:'<p>질문을 빼면 자료가 부족해서 검증하지 못했어요.</p>'}
 ${focus?'<button class="ink" id="switchMode">구별 조합으로 쪽지 쓰기 ↑</button>':''}</div>`
}
