import {duo} from './duo.mjs'

const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const date=s=>s.slice(5).replace('-','/')

function clips(level){
 return [...level.items].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(({name})=>
   `<button type="button" data-film="${escape(name)}" aria-pressed="false"><i aria-hidden="true"></i>${escape(name)}</button>`).join('')
}

function factBox({pairs,hit,prior,without,full},week,n){
 const most=without.indexOf(Math.min(...without))+1
 return `<details id="proof">
 <summary>겹치는 영화가 없는데 둘 다 만족할까?</summary>
 <p>기본 ${n}편에서 두 사람이 두 편씩 고르되 서로 겹치지 않게 골라 봤어요. 사람 순서를 바꾼 경우를 빼면 총 ${pairs}쌍이에요.</p>
 <strong>${pairs}쌍 중 ${hit}쌍</strong>
 <p>두 사람의 영화가 한 답변에 함께 등장한 조합이에요. 그래도 둘이 똑같이 고른 영화는 한 편도 없죠.</p>
 <p class="trend">${[...prior].reverse().concat({week,hit}).map(r=>`<span>${date(r.week)} 주 <b>${r.hit}쌍</b></span>`).join('')}</p>
 <h3>답변 하나를 빼도 그럴까요?</h3>
 <p>빼고 싶은 답변을 누르세요. ${most}번을 빼면 차이가 가장 커요.</p>
 <div id="exclude">${without.map((_,i)=>`<button aria-pressed="false">${i+1}번</button>`).join('')}</div>
 <output id="counter">${hit} / ${pairs}쌍 · 응답 6개 모두 포함</output>
 <section id="loss" hidden><div id="pair" aria-live="polite"></div>
 <button id="another">다음 쌍 보기</button><button id="tryPair">이 두 표로 결과 보기</button></section>
 <button id="broaden" aria-expanded="false" aria-controls="boundary">한 번 나온 영화까지 ${full.size}편으로 늘리면?</button>
 <div id="boundary" hidden>
 <h3>여섯 답변을 모두 넣고 비교했어요</h3>
 ${[{size:n,pairs,hit},full].map(row=>`<div class="rate"><b>${row.size}편</b><meter min="0" max="${row.pairs}" value="${row.hit}"></meter><b>${Number((100*row.hit/row.pairs).toFixed(1))}%</b></div>
 <p>${row.pairs.toLocaleString('ko-KR')}쌍 중 ${row.hit.toLocaleString('ko-KR')}쌍</p>`).join('')}
 <p>추천을 자주 받은 영화로 후보를 좁히면 두 사람의 취향이 한 답변에 같이 나올 가능성도 달라져요. 직접 쓴 영화는 투표 결과에만 반영해요.</p></div>
 <p>실제 참여자 통계가 아닌 가능한 투표 조합 수예요. 세 주 비교는 ${date(week)} 주 기본 후보를 고정했어요. 이번 주 답변 번호는 이전 주와 연결되지 않아요.</p>
 </details>`
}

export function premiere({week,level,prior,extras,analysis,origin}){
 const title='한 편만 같이 | 우리 집 영화 투표와 AI 추천 · 짝꿍문구'
 const description='가족끼리 휴대폰을 돌려 보고 싶은 영화를 몰래 고르세요. AI 답변 여섯 개에 각자의 취향과 모두가 좋아한 한 편이 얼마나 함께 나오는지 비교하고 영화 볼 날을 정해요.'
 const url=origin+'/',source='https://www.genrank.com/ko-kr/q/'+level.slug
 const schema={'@context':'https://schema.org','@type':'WebApplication',name:title,url,description,applicationCategory:'GameApplication',operatingSystem:'Any',inLanguage:'ko',citation:source,offers:{'@type':'Offer',price:'0',priceCurrency:'KRW'}}
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${url}">
 <meta property="og:locale" content="ko_KR"><meta property="og:type" content="website"><meta property="og:title" content="${title}">
 <meta property="og:description" content="${description}"><meta property="og:image" content="${origin}/premiere.png"><meta property="og:url" content="${url}">
 <meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#2b193f">
 <link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="blind.css">
 <script type="application/ld+json">${json(schema)}</script></head><body>
 <header><a class="brand" href="./"><svg aria-hidden="true" width="29" height="26" viewBox="0 0 32 28" fill="#ffcf55"><path d="M1 12H31V24Q31 27 28 27H4Q1 27 1 24ZM0 6L29 0L31 6L2 12Z"/><path stroke="#2b193f" stroke-width="3" d="M6 4L12 11M15 3L21 10M23 0L29 7M6 12L10 17M15 12L19 17M24 12L28 17"/></svg>한 편만 같이</a>
 <nav><button id="experiment">${analysis.pairs}쌍 실험</button><a id="shelfLink" href="theater.html#familyShelf" hidden>가족 기록</a><a id="theaterLink" href="theater.html">빈자리 극장</a></nav></header>
 <main>
 <section id="poster"><div><h1>오늘 밤,<br>우리 통할까?</h1><p>가족끼리 한 대로 투표해요.<br>AI도 같은 영화를 골랐을까요?</p></div>${duo}</section>
 <div class="paper">
 <noscript>투표하려면 자바스크립트를 켜 주세요.</noscript>
 <section id="ballot" tabindex="-1">
 <div class="heading"><h2 id="turn">첫 번째 사람</h2><span id="count" aria-live="polite">0 / 3편</span></div>
 <p class="instruction">같이 봐도 좋은 영화 1~3편을 골라 주세요.</p>
 <div id="choices" role="group" aria-label="보고 싶은 영화">${clips(level)}</div>
 <div id="written"></div>
 <details id="custom"><summary>목록에 없는 영화 직접 쓰기</summary>
 <form id="writeFilm" autocomplete="off"><label for="entry">영화 제목만 입력하세요. 띄어쓰기와 표기가 같아야 같은 영화로 셉니다.</label>
 <div><input id="entry" placeholder="영화 제목" maxlength="60" autocomplete="off" spellcheck="false"><button>추가</button></div></form></details>
 <div id="notice" role="status"></div>
 <div class="dock"><button class="cta" id="seal" disabled>내 선택 가리기</button></div>
 <button id="example" class="minor">혼자라면 두 사람 예시로 보기</button>
 </section>
 <section id="handover" class="center" hidden tabindex="-1">
 <div class="envelope" aria-hidden="true"><b id="number"></b></div>
 <h2 id="sealed"></h2><p id="nextTurn"></p>
 <button id="reveal" class="cta">AI 추천과 비교하기</button>
 <button id="pass">다음 사람 투표하기</button>
 <button id="undo" class="minor">마지막 표 버리고 다시 쓰기</button>
 </section>
 <section id="result" tabindex="-1" hidden>
 <div class="heading"><h2 id="verdict"></h2><b id="people"></b></div>
 <div id="headline"></div><p id="difference"></p>
 <div class="filmstrip" id="strip" role="group" aria-label="AI 답변별 결과"></div>
 <div id="explain" aria-live="polite"></div>
 <div id="ranking"></div>
 <details id="ledger"><summary>가족 득표와 AI 등장 횟수</summary><div id="table"></div></details>
 <button id="comparison" aria-controls="historyTable" aria-expanded="false">같은 표를 지난 두 주에 대입하면?</button>
 <div id="historyTable" hidden></div>
 <div id="finish">
 <h3 id="prompt"></h3><div id="leaders"></div>
 <p id="saveHint">결정한 한 편만 이 브라우저의 가족 기록에 남겨요.</p>
 <div class="dock"><button class="cta" id="chooseMovie"></button></div>
 </div></section>
 <section id="receipt" hidden tabindex="-1">
 <div class="stub">우리 집 상영권</div><h2 id="winner"></h2><p id="status"></p>
 <label for="when">함께 볼 시간 · 한국 시간</label>
 <input id="when" type="datetime-local"><button id="calendar" class="cta">달력에 넣을 파일 받기</button>
 <button id="invite">약속 문구 복사</button><textarea id="manual" aria-label="약속 문구" readonly hidden></textarea><p id="message" role="status"></p>
 <a id="records" href="theater.html#familyShelf">가족 기록에서 다음 주와 비교하기</a>
 </section>
 <button id="restart" class="minor" hidden>새로 투표하기</button>
 </div>
 <aside id="notes">
 ${factBox(analysis,week,level.items.length)}
 <details><summary>질문과 투표 기준</summary>
 <p>“${escape(level.question)}”</p>
 <p>GenRank.com의 ${week} 시작 주 정상 답변 6개에서 추출한 제목 ${level.expanded.names}편 중 2회 이상 나온 ${level.items.length}편을 가나다순으로 보여 줍니다. 한 답변에서는 같은 이름을 한 번만 셉니다. 첫 표를 넣은 뒤 한 명이 비교하거나 최대 여섯 명이 참여할 수 있어요.</p>
 <p>집계 순위는 답변에 등장한 횟수 기준이에요. 영화의 평가나 원래 추천 순서와는 달라요. 직접 쓴 제목이 추출 목록과 일치하지 않으면 0회로 표시돼요. 표기 차이와 동명 영화에 주의하세요. 관람 등급은 따로 확인해 주세요.</p>
 <p>각자의 선택은 서버로 보내지 않고 새 투표나 새로고침 때 지워요. 결과에서 영화별 득표가 공개되므로 소수 인원은 서로의 선택을 짐작할 수 있어요. 최종작은 이 브라우저에 최근 24건까지 저장되고 가족 기록에서 삭제할 수 있어요.</p></details>
 <div class="credit"><a href="${source}">출처 GenRank.com ↗</a><span>${date(week)} 시작 주</span></div>
 </aside>
 </main>
 <footer><a href="theater.html">빈자리 극장</a><a href="demo.mp4">시연 영상</a><a href="film-card-0.html">금지어 쪽지</a><a href="https://github.com/NLNH-ai/genrank-pairs">GitHub</a></footer>
 <script type="application/json" id="show">${json({week,level,prior,extras,analysis})}</script><script src="blind.js"></script></body></html>`.replace(/ +$/gm,'')
}
