const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const seats=[0,1,2,3,4,5]
export const stageFile=(pack,level)=>pack.levels[0].id===level.id?'':level.id+'.html'

export function playbill(level){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
 <rect width="1200" height="630" fill="#182838"/><rect x="27" y="26" width="1146" height="578" fill="none" stroke="#ffc85d" stroke-width="3"/>
 <g font-family="Malgun Gothic, sans-serif" font-weight="bold" text-anchor="middle">
 <text x="600" y="128" font-size="45" fill="#ffd56b">짝꿍문구 · ${level.title}</text>
 <text x="600" y="257" font-size="106" fill="#fff9e8">빈자리 극장</text>
 ${seats.map(i=>`<g transform="translate(${103+170*i},330)"><rect width="144" height="120" rx="27" fill="${i===4?'#bd4436':'#ffd56b'}"/><rect y="107" width="144" height="31" rx="15" fill="${i===4?'#882b27':'#ed9e38'}"/><text x="72" y="78" font-size="49" fill="${i===4?'#fff':'#182838'}">${i===4?'?':i+1}</text></g>`).join('')}
 <text x="600" y="555" font-size="31" fill="#fff9e8">AI 답변 여섯 개를 모두 채우는 조합은?  ·  출처 GenRank.com</text></g></svg>`
}

function ticket({name,mask,count}){
 const places=seats.filter(i=>mask&(1<<i)).map(i=>i+1).join(', ')
 return `<button type="button" data-name="${escape(name)}" aria-pressed="false" aria-label="${escape(name)}, ${count}회, ${places}번 자리">
 <span><strong${name.length>9?' class="long"':''}>${escape(name)}</strong>
 <span class="dots" aria-hidden="true">${seats.map(i=>`<i class="${mask&(1<<i)?'lit':''}"></i>`).join('')}</span></span>
 <b>${count}<small>회</small></b></button>`
}

function proof(level){
 const {items,limit,full,perfect,combos,required,expanded:e}=level
 const num=n=>n.toLocaleString('ko-KR')
 return `<h2>한 번만 나온 후보도 넣으면?</h2>
 <p>${limit}개씩 묶을 수 있는 모든 경우를 셌어요. 순서만 다른 조합은 한 번만 셉니다.</p>
 <table><thead><tr><th>후보</th><th>조합</th><th>만석</th><th>겹침 0 만석</th></tr></thead>
 <tbody><tr><th>2회 이상 ${items.length}개</th><td>${num(combos)}</td><td>${full}</td><td>${perfect}</td></tr>
 <tr><th>전체 ${e.names}개</th><td>${num(e.combos)}</td><td>${e.full}</td><td>${e.perfect}</td></tr></tbody></table>
 <p>${required.length?`게임판의 만석 ${full}개에는 모두 <b>${escape(required.join(' · '))}</b>가 들어가요. 전체에서 이 조건을 만족하는 건 만석 ${e.full}개 중 ${e.withRequired}개예요.`:'게임판에서 만석 조합마다 공통으로 들어가는 후보는 없어요.'}</p>
 <p>${perfect===1&&e.perfect===1?`그래도 한 번도 겹치지 않는 만석은 ${num(e.combos)}개 중 단 하나예요.`:'겹침 0은 여섯 답변 모두에서 선택작이 딱 하나씩만 나온 경우예요.'}</p>`
}

export function theater(pack,level,origin,rewind){
 const {week,levels}=pack
 const {limit,items,theme,id}=level
 const path=l=>stageFile(pack,l)||'index.html'
 const index=levels.indexOf(level),next=levels[(index+1)%levels.length]
 const url=origin+'/'+stageFile(pack,level)
 const title=level.title+' 추천 퍼즐 | 빈자리 극장 · 짝꿍문구'
 const unit=theme==='film'?'편':'개',target=(limit===3?'세':'두')+' '+unit
 const description=`${level.question} — AI 답변 6개를 모두 채우는 ${target}을 찾아 함께 투표해 보세요. ${level.combos}개 조합 중 만석은 ${level.full}개. 출처 GenRank.com`
 const source='https://www.genrank.com/ko-kr/q/'+level.slug
 const compare=rewind?.week===week&&rewind.prior.length===2&&items.every((t,i)=>t.name===rewind.names[i])
 const schema={'@context':'https://schema.org','@type':'WebApplication',name:title,url,description,applicationCategory:'GameApplication',operatingSystem:'Any',inLanguage:'ko',citation:source,offers:{'@type':'Offer',price:'0',priceCurrency:'KRW'}}
 const json=obj=>JSON.stringify(obj).replaceAll('<','\\u003c')
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <title>${title}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${url}">
 <meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${title}">
 <meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/stage-${id}.png">
 <meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#fff5df"><link rel="icon" href="flower.svg">
 <link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="stage.css"><script type="application/ld+json">${json(schema)}</script></head>
 <body><header><a class="logo" href="./"><span aria-hidden="true">✦</span> 짝꿍문구</a>
 <a class="letters" href="film-card-0.html">금지어 쪽지</a>
 <select id="genre" aria-label="상영관 바꾸기">${levels.map(l=>`<option value="${path(l)}" ${l===level?'selected':''}>${l.title}</option>`).join('')}</select></header>
 <main><div id="health" hidden><span></span> <button id="retry">다시 확인</button></div>
 <noscript>게임을 하려면 자바스크립트를 켜 주세요.</noscript>
 <div class="intro"><h1>빈자리 극장</h1><div><h2>${target}으로 여섯 자리를 채워요</h2>
 <p>의자 하나가 AI 답변 하나예요. 작품을 고르면 그 이름이 나온 자리에 불이 켜져요.</p></div></div>
 <div class="game"><div class="left">
 <section class="stage" aria-label="답변 여섯 자리">
 <div class="beam"></div><div class="drape"></div><div class="drape right"></div>
 <div class="screen"><span>${level.title} <span class="star">✦</span> <span id="status">상영 준비</span></span><strong id="filled">0/6</strong></div>
 <div class="chairs">${seats.map(i=>`<button id="seat${i+1}" class="seat" aria-label="${i+1}번 자리"><b>${i+1}</b><span></span></button>`).join('')}</div>
 <div class="subtitle" id="cue" role="status"></div></section>
 <div class="quick"><button id="hint">힌트 보기</button>${compare?'<button id="marathon" aria-pressed="false">3주 도전</button>':''}<button id="reset">↺ 다시 고르기</button></div></div>
 <div class="rightPane"><div class="counter"><b>${theme==='film'?'영화':'보드게임'} 고르기 <span id="picked"></span></b><small>숫자는 등장 횟수</small></div>
 <div id="bill">${items.map(ticket).join('')}</div>
 <div id="actions"><button id="vote" hidden>함께 투표하고 약속 잡기 →</button><button id="top">많이 나온 ${target} 골라 보기</button></div>
 </div></div>
 <section class="study">
 <div class="discover">${compare?'<button id="pastToggle" aria-expanded="false" aria-controls="past">지난 두 주에도 통할까?</button>':''}<button id="proofToggle" aria-expanded="false" aria-controls="facts">${level.combos}개 조합의 비밀</button></div>
 <div id="past" class="panel" hidden></div><div id="facts" class="panel" hidden>${proof(level)}</div>
 <div class="line"><a href="${source}">출처 GenRank.com ↗</a><span>${week} 시작 주</span></div>
 <details><summary>질문과 좌석표 확인하기</summary>
 <p>“${escape(level.question)}”</p>
 <p>영화와 보드게임 질문 16개 중 ${levels.length}개를 골랐어요. 각 질문에서 이름이 추출된 정상 답변 6개에 번호를 붙였어요. 한 답변 안에서 같은 이름은 한 번만 셉니다.</p>
 <table class="grid"><thead><tr><th>후보 · 좌석</th>${seats.map(i=>`<th>${i+1}</th>`).join('')}</tr></thead><tbody>${items.map(t=>`<tr><th>${escape(t.name)}</th>${seats.map(i=>`<td>${t.mask&(1<<i)?'●':'·'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p>불이 켜진 서로 다른 좌석이 점수예요. 겹침은 고른 작품의 등장 횟수 합에서 점수를 뺀 값이에요. 관객 수나 작품의 인기, 적합성을 뜻하지 않아요. 함께 볼 때는 등급과 이용 가능 여부를 따로 확인하세요.</p></details>
 </section><section class="more"><h2>다음 상영관 <span id="record"></span></h2>
 <nav>${levels.map(l=>`<a href="${path(l)}" data-id="${l.id}"${l===level?' aria-current="page"':''}>${l.title}</a>`).join('')}</nav>
 <a class="next" href="${path(next)}">${next.title} 도전하기 →</a></section></main>
 <footer><a href="film-card-0.html">금지어 쪽지</a><a href="eraser.html">질문 지우개</a><a href="lunch.html">점심 짝꿍</a><a href="sticker.html">스티커</a></footer>
 <script type="application/json" id="show">${json({week,level,prior:compare?rewind.prior:[]})}</script><script src="stage.js"></script></body></html>`
}
