import {categories} from '../src/api.mjs'
import {mascot} from './art.mjs'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function page({id,pack,round,origin}){
 const [topic,slug]=categories[id], board=pack.boards[round]
 const demo=pack.week==='practice'
 const source='https://www.genrank.com/ko-kr/c/'+slug
 const title=`짝꿍문구 · ${topic} ${round+1}탄 | AI가 함께 말한 짝을 찾아요`
 const count=pack.boards.length
 const date=demo?'연습용 가상 데이터':pack.from+' ~ '+pack.week+' 시작 주'
 const href=(cat,i)=>cat+'-'+(i+1)+'.html'
 const appData={board,week:pack.week,topic,id,round}
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title}</title><meta name="description" content="${escape(board.names.join(', '))}. 스티커 여섯 장을 세 쌍으로 묶어 최고 점수에 도전하세요.">
 <link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="style.css">
 <meta property="og:title" content="${title}"><meta property="og:description" content="같은 AI 답변에서 자주 만난 두 이름을 찾아 15가지 조합 중 1등에 도전하세요.">
 <meta property="og:image" content="${origin}/share-${id}.png">
 <meta name="theme-color" content="#fff8df">
 ${demo?'<meta name="robots" content="noindex">':`<link rel="canonical" href="${origin}/${href(id,round)}">`}
 </head><body>
 <header><div class="wrap"><a href="index.html" class="logo">${mascot(2)}짝꿍문구</a>
 <div class="tools">${demo?'<span class="practice">연습판</span>':''}<button id="sound" aria-pressed="false" aria-label="효과음">소리 끔</button><button id="help">게임 방법</button></div></div></header>
 <main class="wrap">
 <section class="desk" aria-labelledby="challenge">
 <div class="headline"><h1 id="challenge">AI가 같이 말한 짝은?</h1>
 <p>스티커 두 장을 눌러 보세요. 같은 답변에 자주 나온 짝일수록 점수가 높아요.</p></div>
 <nav aria-label="문제 주제">${Object.keys(categories).map(c=>`<a ${c===id?'aria-current="page"':''} href="${href(c,0)}">${categories[c][0]}</a>`).join('')}<span>${round+1} / ${count}판</span></nav>
 <div class="album">
 <div class="board">${board.names.map((name,i)=>`<button type="button" class="card" aria-pressed="false" aria-label="${escape(name)}"><span class="sticker">${mascot(i)}<strong class="${name.length>10?'long':''}">${escape(name)}</strong></span><small></small></button>`).join('')}</div>
 <div class="controls"><span id="hint" role="status">첫 번째 짝을 골라 주세요</span><button id="reset" disabled>↺ 다시 고르기</button></div>
 </div>
 </section>
 <aside class="receipt" aria-label="짝꿍 영수증"><div class="slip">
 <div class="ticket"><span>짝꿍문구</span><span>${topic} · ${round+1}탄</span></div>
 <h2 id="receiptTitle">내 짝꿍 영수증</h2><div id="status" aria-live="polite"></div>
 <ol id="pairs"></ol>
 <div id="total"></div>
 <p id="insight" hidden></p>
 <button class="main" id="check" disabled>점수 확인하기</button>
 <div id="after" hidden>
 <button class="main" id="compare">최고 조합 보기</button>
 <div class="actions"><button id="share">친구에게 도전장</button><a href="${round+1<count?href(id,round+1):href(({food:'film',film:'play',play:'food'})[id],0)}">다음 문제 ›</a></div>
 <button id="save">도전장 이미지 저장</button>
 <div id="message" role="status"></div>
 <input id="copy" readonly hidden aria-label="복사할 도전장 주소">
 </div>
 <div class="barcode"></div>
 </div></aside>
 <footer><div>${demo?'<strong>연습판 · 가상 데이터</strong> 실제 AI 측정값과 달라요.':`<strong>측정 기간</strong> ${date} · 4주`}</div>
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com ↗</a></footer>
 </main>
 <dialog id="guide"><button id="close" aria-label="닫기">×</button><h2>짝꿍문구 이용법</h2>
 <p>① 두 이름이 같은 AI 답변에 얼마나 자주 나왔을지 생각하며 세 쌍을 만드세요. 묶은 스티커를 누르면 짝이 풀려요.</p>
 <p>② 공동 언급 답변 한 건에 1점. 세 쌍의 점수를 합쳐 가능한 15가지 조합과 비교해요. 같은 답변에 두 쌍이 들어가면 각각 1점이에요.</p>
 <p>③ 점수를 확인하면 가장 좋은 짝을 볼 수 있어요. 도전장을 보내 같은 문제를 친구와 겨뤄 보세요.</p>
 <p>${demo?'지금은 가상 숫자로 규칙을 익히는 연습판이에요.':'GenRank.com이 최근 4주간 수집한 한국어 AI 답변을 사용해요. 매주 새 문제로 바뀝니다.'} 공동 언급 횟수는 판매량이나 품질을 뜻하지 않아요.</p>
 <a href="${source}" target="_blank" rel="noopener">출처: GenRank.com · ${date} ↗</a>
 </dialog>
 <script type="application/json" id="data">${JSON.stringify(appData).replaceAll('<','\\u003c')}</script>
 <script src="game.js"></script></body></html>`
}
