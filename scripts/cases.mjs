import {mascot} from './art.mjs'
import {categories} from '../src/api.mjs'
import {cardFile} from '../src/note.mjs'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const gen='https://www.genrank.com/ko-kr/'
const letters=['A','B']
const fruit=`<svg viewBox="0 0 155 116" aria-hidden="true" stroke="#222920" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
 <g transform="rotate(-17 45 65)"><path fill="#f86448" d="M11 57C6 25 86 18 82 56Q74 99 49 102Q23 98 11 57Z"/>
 <path fill="#70be71" d="M47 33Q30 17 19 29L34 36 22 47 42 44 51 54 55 42 72 43 60 32 70 19Q57 16 47 33Z"/>
 <path d="M28 57v3m19 6v3m-11 9v3m23-24v3m-6 22v3" stroke="#fff5bc"/></g>
 <circle cx="102" cy="68" r="38" fill="#ffb52d"/><path d="M102 32Q97 14 84 12M103 28Q109 4 135 11Q128 33 103 28" fill="#62b56b"/>
 <path d="M90 60v6m21-6v6m-16 9q6 8 12 0" fill="none"/><path d="m145 27 3 7 6 2-6 3-3 6-2-6-6-3 6-2Z" fill="#fff"/>
 </svg>`
export function caseList(sets){
 const cases=Object.values(sets).flatMap(({theme,cases,cards,week})=>cases.map(c=>{
   const i=cards.findIndex(card=>card.name===c.name)
   return {...c,theme,week,card:cardFile(theme,i)}
 }))
 return cases.sort((a,b)=>Number(b.name==='할리갈리')-Number(a.name==='할리갈리')||Number(b.name==='국제시장')-Number(a.name==='국제시장'))
}
export const caseFile=i=>i?'case-'+i+'.html':'eraser.html'
export function puzzle(cases,index,origin){
 const c=cases[index],title='질문 지우개 | '+c.name+' · '+c.clue.word+' 단서로 질문 찾기'
 const desc='같은 '+c.name+', 다른 두 질문. GenRank.com AI 답변에서 한쪽에만 등장한 단서 ‘'+c.clue.word+'’. 지워진 질문을 찾아 친구에게 도전하세요.'
 const subject=(c.name.charCodeAt(c.name.length-1)-44032)%28?'이':'가'
 const link=origin+'/'+caseFile(index)
 const n=cases.length
 const next=caseFile((index+1)%n)
 const url=i=>gen+'q/'+encodeURIComponent(c.sides[i].slug)
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${link}">
 <meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${link}"><meta property="og:image" content="${origin}/case-${index}.png">
 <meta name="theme-color" content="#fff7e3"><link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="eraser.css"></head><body>
 <header><a href="${caseFile(0)}">${mascot(1)}질문 지우개</a><a href="${cardFile('film',0)}">금지어 쪽지 ↗</a></header>
 <div id="health" hidden><span role="status"></span><button id="retry">다시 확인</button></div>
 <main>
 <div class="casebook">
 <section class="poster">
 <div class="serial">사건 ${String(index+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}　·　${c.theme==='play'?'보드게임':'한국 영화'}</div>
 <h1>AI가 <em>‘${c.clue.word}’</em>${(c.clue.word.charCodeAt(c.clue.word.length-1)-44032)%28?'을':'를'}<br>언급한 쪽은?</h1>
 <p>두 질문 모두 <b>‘${c.name}’</b>${subject} 답변에 나왔어요.<br>단서가 나온 쪽은 딱 하나예요.</p>
 <div class="scene"><div><small>발견한 단어</small><strong class="${c.clue.word.length>3?'long':''}">${c.clue.word}</strong></div>${c.clue.word==='과일'?fruit:mascot([0,1,2,4,5][index%5])}</div>
 </section>
 <section class="pick"><div id="choices"><h2>지워진 질문을 골라 보세요</h2>
 ${c.sides.map((s,i)=>`<button data-pick="${i}"><b>${letters[i]}</b><span>${esc(s.text)}<small>${c.name} 포함 답변 ${s.n}개</small></span></button>`).join('')}
 <p id="progress"></p></div>
 <div hidden id="result" tabindex="-1"><small id="verdict"></small><h2 id="outcome"></h2>
 ${c.sides.map((s,i)=>`<section class="proof"><a href="${url(i)}">${letters[i]} · ${esc(s.text)} ↗</a><div class="score"><div></div><b></b></div></section>`).join('')}
 <label>단어를 바꾸면 어떻게 달라질까요?</label>
 <div id="terms">${c.terms.map((t,i)=>`<button data-word="${i}" aria-pressed="${t.word===c.clue.word}">${t.word}</button>`).join('')}</div>
 <p id="fact" role="status"></p>
 <a class="action" href="${next}" id="next">다음 사건 →</a><button id="share">같은 문제 복사</button><input hidden readonly aria-label="문제 링크" id="link">
 <a class="make" href="${c.card}">${c.name} 금지어로 친구에게 한 줄 쪽지 쓰기 ↗</a></div></section></div>
 <div class="meta"><a href="${gen}c/${categories[c.theme][1]}">출처: GenRank.com ↗</a> · ${c.week} 시작 주</div>
 <details><summary>왜 같은 이름인데 답이 다를까요?</summary>
 <p>‘${c.name}’${subject} 추출된 답변만 비교해요. A는 ${c.sides[0].n}개, B는 ${c.sides[1].n}개예요. 단서 ‘${c.clue.word}’의 등장 횟수는 A에서 ${c.clue.hits[0]}회, B에서 ${c.clue.hits[1]}회예요. <a href="${url(0)}">질문 A ↗</a> · <a href="${url(1)}">질문 B ↗</a></p>
 <p>각 질문에 해당 이름이 나온 답변이 3개 이상일 때만 비교합니다. 후보 사전에서 질문에 그대로 쓰인 말은 빼고, 한쪽 답변에만 2회 이상 등장한 단어 중 등장 비율 차이가 가장 큰 사례를 이름별로 골랐어요. 다른 단어로 바꾸면 질문에 이미 쓰인 말도 표시됩니다.</p>
 <p>답변 본문 전체에서 같은 표현이 여러 번 나와도 한 번만 세요. 다른 대상을 설명하는 대목도 포함될 수 있어요. 일부러 차이가 큰 예를 고른 작은 표본이라 질문이 차이의 원인이라고 볼 수 없어요.</p></details>
 <section class="shelf"><h2>내 사건 수첩</h2><a id="daily" href="${next}">오늘의 사건 ↗</a><nav>${cases.map((item,i)=>`<a href="${caseFile(i)}" ${i===index?'aria-current="page"':''}>${item.name}</a>`).join('')}</nav>
 <small>첫 선택만 이 기기에 남겨요. 오늘의 사건은 한국 시각 자정에 바뀌어요.</small></section>
 </main><footer><a href="theater.html">빈자리 극장</a><a href="demo.mp4">시연 영상</a><a href="games.html">보드게임 쪽지</a><a href="https://github.com/NLNH-ai/genrank-pairs">GitHub</a></footer>
 <script type="application/json" id="case">${JSON.stringify({c,index}).replaceAll('<','\\u003c')}</script><script src="eraser.js"></script></body></html>`
}
