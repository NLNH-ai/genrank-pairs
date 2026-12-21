import {categories} from '../src/api.mjs'
import {mascot} from './art.mjs'
import {discovery} from '../src/rescue.mjs'
import {letter} from '../src/letters.mjs'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function page({id,pack,round,origin,traps=0}){
 const [topic,slug]=categories[id], board=pack.boards[round]
 const demo=pack.week==='practice'
 const source='https://www.genrank.com/ko-kr/c/'+slug
 const {locked,gain,best}=discovery(board)
 const story=letter(board,locked.pair)
 const bars=story?story.pair.map((i,k)=>`<div><a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/e/${encodeURIComponent(board.entities[i].slug)}">${escape(board.names[i])}</a><span>${story.both} / ${story.totals[k]}건</span><strong>${story.percent[k]}%</strong></div><meter value="${story.percent[k]}" max="100" aria-label="${escape(board.names[i])} 답변 중 함께 나온 비율"></meter>`).join(''):''
 const title=traps?`짝꿍문구 | 가장 센 짝이 ${gain}점 손해? 한 수 뒤집기`:`짝꿍문구 · ${topic} ${round+1}탄 | AI가 함께 말한 짝을 찾아요`
 const count=pack.boards.length
 const date=demo?'연습용 가상 데이터':pack.from+' ~ '+pack.week+' 시작 주'
 const href=(cat,i)=>cat+'-'+(i+1)+'.html'
 const appData={board,week:pack.week,topic,id,round,date,source,traps}
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title}</title><meta name="description" content="${escape(board.names.join(', '))}. 스티커 여섯 장을 세 쌍으로 묶어 최고 점수에 도전하세요.">
 <link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="style.css">
 <meta property="og:title" content="${title}"><meta property="og:description" content="${traps?'같은 두 이름의 동반 등장 비율은 왜 다를까요? AI 짝사랑 퀴즈와 한 수 뒤집기에 도전하세요.':'같은 AI 답변에서 자주 만난 두 이름을 찾아 15가지 조합 중 1등에 도전하세요.'}">
 <meta property="og:type" content="website"><meta property="og:url" content="${origin}/${traps?'sticker.html':href(id,round)}">
 <meta property="og:image" content="${origin}/share-${id}.png">
 <meta name="theme-color" content="#fff8df">
 ${demo||origin.startsWith('http:')?'<meta name="robots" content="noindex">':`<link rel="canonical" href="${origin}/${traps?'sticker.html':href(id,round)}">`}
 </head><body>
 <header><div class="wrap"><a href="index.html" class="logo">${mascot(2)}짝꿍문구</a>
 <div class="tools">${demo?'<span class="practice">연습판</span>':'<a href="lunch.html">점심 뽑기</a>'}<button id="sound" aria-pressed="false" aria-label="효과음">소리 끔</button><button id="help">게임 방법</button></div></div></header>
 <div class="wrap" id="health" hidden><span role="status"></span><button id="retry">다시 확인</button></div>
 <main class="wrap">
 <section class="desk" aria-labelledby="challenge">
 ${traps?'<button id="daily">✉ 오늘의 짝사랑 퀴즈 · 매일 한 통</button>':''}
 <div class="headline"><h1 id="challenge">${traps?'가장 센 짝이 '+gain+'점 손해?':'AI가 같이 말한 짝은?'}</h1>
 <p id="intro">${traps?`AI 답변에 가장 자주 함께 나온 ${locked.pair.map(i=>escape(board.names[i])).join('·')}(${locked.value}건).<br>이 짝을 고정하면 3가지 중 최고 <mark>${locked.pairs.map(([a,b])=>board.weights[a][b]).join(' + ')} = ${locked.ceiling}점</mark>, 전체 15가지 중 최고 <mark>${best}점</mark>!`:'같은 AI 답변에 자주 나온 두 이름을 눌러 세 쌍을 완성하세요.'}</p>
 ${demo?'':`<a class="source" target="_blank" rel="noopener" href="${source}">출처: GenRank.com ↗ · ${date} · 4주</a>`}</div>
 <div class="modes" role="group" aria-label="게임 선택"><button id="rescue" aria-pressed="${!!traps}" ${traps?'':'hidden'}>한 수 뒤집기</button><button id="solo" aria-pressed="${!traps}">혼자 풀기</button>
 <button id="duo" aria-pressed="false">둘이 대결</button><span id="turn">15가지 조합 중 1위에 도전!</span></div>
 <nav aria-label="문제 주제">${Object.keys(categories).map(c=>`<a ${c===id?'aria-current="page"':''} href="${href(c,0)}">${categories[c][0]}</a>`).join('')}<span>${round+1} / ${count}판</span></nav>
 <div class="album">
 <div class="board">${board.names.map((name,i)=>`<button type="button" class="card" aria-pressed="false" aria-label="${escape(name)}"><span class="sticker">${mascot(i)}<strong class="${name.length>10?'long':''}">${escape(name).replace(/마라탕$/,'<wbr>마라탕')}</strong></span><small></small></button>`).join('')}</div>
 <div class="controls"><span id="hint" role="status">${traps?'서로 다른 색의 두 장을 바꿔 보세요':'첫 번째 짝을 골라 주세요'}</span><button id="reset" disabled>↺ 다시 고르기</button></div>
 </div>
 <div class="stamps" aria-label="이번 주 문제 선택"><span>${demo?'연습':'이번 주'} 도장</span>
 ${pack.boards.map((_,i)=>`<a href="${href(id,i)}" aria-label="${i+1}탄" ${i===round?'aria-current="page"':''}>${i+1}</a>`).join('')}
 <small id="collected"></small></div>
 <section id="lab" hidden aria-label="데이터로 복기하기">
 <section id="trap"><h2 id="trapTitle"></h2><p id="trapText"></p><button id="pin" aria-pressed="false">고정한 조합 보기</button></section>
 <h2>딱 두 장만 바꾼다면?</h2>
 <p id="swapText"></p>
 <button id="swap" aria-pressed="false">교환해 보기</button>
 <details id="proof"><summary>세 쌍의 점수 근거 보기</summary><div id="proofRows"></div>
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com · ${date} ↗</a></details>
 </section>
 </section>
 <aside class="receipt" aria-label="짝꿍 영수증"><div class="slip">
 <div class="ticket"><span>짝꿍문구</span><span>${topic} · ${round+1}탄</span></div>
 <h2 id="receiptTitle">내 짝꿍 영수증</h2><div id="status" aria-live="polite"></div>
 <div id="players" hidden><button id="p1"></button><button id="p2"></button></div>
 <ol id="pairs"></ol>
 <div id="total"></div>
 <p id="insight" hidden></p>
 ${story?`<section id="finding" ${traps?'':'hidden'}><b>AI 답변 속 짝사랑</b><p>각 이름이 나온 답변 중 상대도 함께 나온 비율</p>${bars}
 <p>${story.pair.map((i,k)=>escape(board.names[i])+'만 나온 답변 '+(story.totals[k]-story.both)+'건').join(', ')}. 두 이름만 비교한 결과예요.</p>
 <small>공통 답변 ${story.both}건${story.info?' · 질문 '+story.info.questions+'개 · 채널 '+story.info.surfaces+'개':''}</small>
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com ↗</a></section>`:''}
 ${traps?`<p id="sample">고른 외식 ${count}판 중 ${traps}판에서 가장 센 짝을 지키면 최고점을 놓쳐요. <a href="food-1.html">1탄 확인 ›</a></p>`:''}
 <button class="main" id="check" disabled>점수 확인하기</button>
 <div id="after" hidden>
 <button id="again" hidden>↺ 같은 문제 다시 풀기</button>
 <button class="main" id="invite" hidden>친구에게 두 장 바꾸기 출제</button>
 <button class="main" id="compare">최고 조합 보기</button>
 <div class="actions"><button id="share">친구에게 도전장</button><a href="${round+1<count?href(id,round+1):href(({food:'film',film:'play',play:'food'})[id],0)}">다음 문제 ›</a></div>
 <button id="save">도전장 이미지 저장</button>
 <div id="message" role="status"></div>
 <input id="copy" readonly hidden aria-label="복사할 도전장 주소">
 </div>
 <div class="barcode"></div>
 </div></aside>
 <footer><div>${demo?'<strong>연습판 · 가상 데이터</strong> 실제 AI 측정값과 달라요.':`<strong>측정 기간</strong> ${date} · 4주`}</div>
 ${origin.startsWith('https:')?'<a href="demo.mp4" target="_blank" rel="noopener">시연 영상 ↗</a><a href="https://github.com/NLNH-ai/genrank-pairs" target="_blank" rel="noopener">GitHub ↗</a>':''}
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com ↗</a></footer>
 </main>
 ${traps?`<dialog id="letter" aria-labelledby="question"><button id="seal" aria-label="편지 닫기">×</button>
 <div class="postage">짝꿍문구 우체국 · <span id="postDate"></span></div>
 <h2 id="question">누가 더 자주 상대와 함께 나올까요?</h2>
 <p>각 이름이 나온 AI 답변 중 상대도 함께 나온 비율이 더 높은 쪽을 고르세요.</p>
 <div id="choices"></div><div role="status" id="answer"></div>
 <small id="history"></small><p>매일 한국 시간 자정에 다음 문제가 열립니다. 기록은 이 브라우저에만 저장해요.</p>
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com · ${date} ↗</a>
 </dialog>`:''}
 <dialog id="pass" aria-labelledby="handover"><div class="handover-art">${mascot(1)}${mascot(0)}</div>
 <h2 id="handover">두 번째 차례예요</h2>
 <p>첫 번째 조합을 가렸어요. 휴대폰을 친구에게 건네고, 같은 여섯 장을 새로 맞춰 보세요.</p>
 <button id="take" class="main">두 번째 사람 시작</button></dialog>
 <dialog id="guide"><button id="close" aria-label="닫기">×</button><h2>짝꿍문구 이용법</h2>
 <p>한 수 뒤집기에서는 이미 색으로 묶인 세 쌍에서 서로 다른 색의 두 장을 눌러 자리를 바꾸세요. 한 번의 교환으로 목표 점수를 만들면 성공!</p>
 <p>① 두 이름이 같은 AI 답변에 얼마나 자주 나왔을지 생각하며 세 쌍을 만드세요. 묶은 스티커를 누르면 짝이 풀려요.</p>
 <p>② 공동 언급 답변 한 건에 1점. 세 쌍의 점수를 합쳐 가능한 15가지 조합과 비교해요. 같은 답변에 두 쌍이 들어가면 각각 1점이에요.</p>
 <p>③ 점수를 확인하면 가장 좋은 짝을 볼 수 있어요. 도전장을 보내 같은 문제를 친구와 겨뤄 보세요.</p>
 <p>둘이 대결할 땐 한 기기를 번갈아 사용해요. 두 번째 사람이 세 쌍을 다 고를 때까지 첫 번째 조합과 점수는 숨겨요.</p>
 <p>${demo?'지금은 가상 숫자로 규칙을 익히는 연습판이에요.':'GenRank.com이 최근 4주간 수집한 한국어 AI 답변을 사용해요. 매주 새 문제로 바뀝니다.'} 공동 언급 횟수는 판매량이나 품질을 뜻하지 않아요.</p>
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com · ${date} ↗</a>
 </dialog>
 <script type="application/json" id="data">${JSON.stringify(appData).replaceAll('<','\\u003c')}</script>
 <script src="game.js"></script></body></html>`
}
