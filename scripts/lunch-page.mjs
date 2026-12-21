import {menus,census,match} from '../src/lunch.mjs'
import {mascot} from './art.mjs'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const shapes=[
 '<rect x="10" y="57" width="84" height="27" rx="13" fill="#ffab36"/><rect x="7" y="48" width="90" height="22" rx="11" fill="#8b472f"/><path fill="#ffde55" d="M11 49h81L66 71 39 57 20 65Z"/><path fill="#9ac852" d="M14 41Q-4 46 8 54T26 52Q36 64 49 53Q59 64 74 53Q91 63 98 54T89 40Z"/><path fill="#ffb647" d="M9 42C9 2 94 2 95 42Q95 49 87 49H17Q9 49 9 42Z"/><path stroke="#fff8dd" d="m26 26 4-3m21-5 4 2m17 1 3 4"/>',
 '<g transform="rotate(28 52 48)"><path fill="#fffdf1" d="M44 56V76C28 77 36 98 49 89C65 100 71 79 57 76V54Z"/><path fill="#ff9644" d="M29 63C7 51 18 5 52 6C90 4 95 59 67 64L51 72Z"/><path d="M32 24L37 20M64 18L69 22M30 48L32 51M69 49L73 46" stroke="#ba4a20"/></g>',
 '<g transform="rotate(-10 50 45)"><path fill="#ffda4e" d="M10 25L91 20 61 89Q55 94 51 87Z"/><path fill="#f28a41" d="M8 31Q-4 22 11 14Q48 -1 91 10Q102 16 93 27Q42 18 8 31Z"/><g fill="#ee593e"><circle cx="32" cy="37" r="8"/><circle cx="70" cy="36" r="9"/><circle cx="57" cy="70" r="7"/></g></g>'
]
export const snack=i=>`<svg aria-hidden="true" viewBox="0 0 104 96" fill="none" stroke="#27201e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${shapes[i]}<g transform="translate(${i===2?54:51} ${[33,37,47][i]})"><path d="M-11 -2v5M11 -2v5M-5 4Q0 11 5 4"/></g></svg>`
export function lunchPage(data,origin){
 const {weeks,models}=data
 const today=weeks[0].week
 const counts=census(data)
 const code=counts.examples[0]||'000'
 const chosen=menus.map((m,i)=>m.brands[code[i]]).join(' · ')
 const top=w=>match(w,code).leaders.map(i=>esc(models[i])).join(' + ')||'일치 없음'
 const title='짝꿍문구 | 내 점심 짝꿍 AI 찾기'
 origin+='/lunch.html'
 const description=`버거·치킨·피자 세 번의 선택으로 내 주문과 가장 가까운 AI를 찾아요. 64가지 중 ${counts.flipped}가지 주문은 한 주 사이 1위가 완전히 바뀌었어요.`
 const url='https://www.genrank.com/ko-kr/'
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title}</title>
 <meta name="description" content="${description}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#fcf3dc"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${origin}"><meta property="og:image" content="${new URL('lunch.png',origin)}">
 ${origin.startsWith('https:')?'<link rel="canonical" href="'+origin+'">':'<meta name="robots" content="noindex">'}
 <link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="lunch.css"></head>
 <body><header><nav><a href="./" class="logo">${mascot(2)} 짝꿍문구</a><a href="sticker.html">스티커 퍼즐 ↗</a><a href="#report">분석 노트</a></nav></header>
 <main><div id="health" hidden><span role="status"></span><button id="retry">다시 확인</button></div>
 <div class="counter"><section class="menu"><div class="kicker"><span>LUNCH CLUB</span> 제${today.slice(5).replace('-','')}호 · AI ${models.length}곳</div>
 <svg class="seal" viewBox="0 0 140 122" aria-hidden="true"><path d="M16 17Q40 6 73 8L113 14 104 110 73 102 52 111 26 99Z" fill="#fffefa" stroke="#32271d" stroke-width="3"/><path d="M21 26L102 22" stroke="#c33d25" stroke-width="5" stroke-dasharray="6 4"/><g transform="translate(21,21) scale(.61) rotate(-16 50 50)">${mascot(2)}</g><path fill="#ffce37" stroke="#30201c" stroke-width="2" d="M118 45L124 59 136 63 124 66 118 80 114 67 102 63 114 58Z"/></svg>
 <h1>내 점심 짝꿍은<br><em>어떤 AI</em>일까?</h1>
 <p id="guide">한 줄에 하나씩 고르면 내 짝꿍이 나와요.</p>
 <div class="pad">${menus.map((menu,i)=>`<fieldset><legend>${menu.label} 고르기</legend><div class="dish">${snack(i)}<b>${menu.label}</b></div><div class="options">${menu.brands.map((b,j)=>`<button data-menu="${i}" data-item="${j}" aria-pressed="false">${b}</button>`).join('')}</div></fieldset>`).join('')}</div>
 <div class="progress"><span id="progress" role="status">0 / 3 선택</span><button id="replay" hidden>지난 주문</button><button id="reset">다시 고르기 ↺</button></div>
 <p class="credit"><a href="${url}c/services-restaurant-brands">출처: GenRank.com ↗</a> · ${today} 시작 주</p></section>
 <aside id="ticket" tabindex="-1" aria-label="점심 짝꿍 영수증"><div class="print"><div class="letterhead">짝꿍문구 식권 <time>${today}</time></div>
 <div id="result" aria-live="polite"><div class="stack">${[1,0,2].map(snack).join('')}</div>
 <h2>같은 주문인데<br>짝꿍이 바뀌었다!</h2><p>지난주와 이번 주를 비교하니 64가지 주문 중 <mark>${counts.flipped}가지</mark>는 1위 AI가 한 곳도 겹치지 않았어요.</p>
 <div class="dots" aria-label="전체 64개 중 ${counts.flipped}개 변경">${Array.from({length:64},(_,i)=>i<counts.flipped?'<i></i>':'<i class="plain"></i>').join('')}</div>
 <button class="primary example">이 주문으로 확인하기 ↓</button><p class="fine">${chosen}</p></div>
 <div id="actions" hidden><button class="primary" id="share">친구와 주문 비교하기 ↗</button><button id="edit">메뉴 다시 고르기 ↑</button><p role="status" id="message"></p><input id="copy" aria-label="친구에게 보낼 주소" readonly hidden></div>
 <a class="source" href="#proof">출처: GenRank.com · 계산 근거 보기 ↓</a><div class="barcode"></div></div></aside></div>
 <section id="report"><div class="kicker">짝꿍문구 관찰 일지 · ${weeks[1].week} → ${today}</div><h2>입맛은 그대로인데, 짝꿍은?</h2>
 <div class="columns"><article><h3>한 주 뒤에 같은 주문을 넣으면</h3>
 <p>${chosen}</p><p class="before">${top(weeks[1])} → <strong>${top(weeks[0])}</strong></p>
 <p>64개 주문을 전부 비교했어요. 공동 1위가 일부 바뀐 경우까지 합쳐 ${counts.changed}개, 이전 1위가 모두 사라진 경우는 ${counts.flipped}개예요.</p>
 <button class="example">이 조합 직접 열기 →</button></article>
 <article><h3>한 가지만 바꾸면 누가 이길까?</h3>
 ${menus.map((m,i)=>`<div class="bar">${m.label}<meter min="0" max="96" value="${counts.byMenu[i]}" aria-label="${m.label} 교체 시 역전 수"></meter><b>${counts.byMenu[i]} / 96</b></div>`).join('')}
 <p>이번 주 두 메뉴를 고정하고 남은 하나만 바꿨을 때 1위가 전부 교체된 횟수예요. 메뉴별 16개 고정 조합에 서로 다른 교환 6개씩을 대조했어요.</p></article></div>
 <details id="proof"><summary>실제 질문 3개와 계산 방법</summary><p>GenRank.com에서 ${weeks.at(-1).week}부터 ${today}까지 4주간 같은 한국어 질문에 매번 정상 응답하고 이름이 추출된 공통 채널 ${models.length}곳을 비교했어요. 최신 주에만 있는 서비스는 제외했어요.</p>
 ${menus.map((m,i)=>`<a class="question" href="${url}q/${m.slug}">${esc(data.questions[i])} ↗</a>`).join('')}
 <p>각 질문의 네 후보 중 답변에서 앞선 순서대로 4·3·2·1점, 언급이 없으면 0점이에요. 원본 rank가 같으면 같은 점수를 주고 다음 순위를 건너뛰어요. BBQ와 제너시스BBQ 표기, 도미노피자와 도미노(피자 프랜차이즈) 표기는 각각 합쳤어요. 12점 만점으로 동점자는 모두 공동 1위예요.</p>
 <p>집계 버전은 오래된 주부터 ${weeks.map(w=>esc(String(w.version))).reverse().join(' → ')}입니다. 답변과 집계 방식이 모두 달라질 수 있어요. 네 후보씩 정한 게임의 비교 결과이며 실제 선호도나 AI의 품질을 뜻하지 않아요.</p>
 <a href="${url}c/services-restaurant-brands">출처: GenRank.com · 외식 프랜차이즈 ↗</a></details>
 <a class="next" href="sticker.html">이번에는 두 장만 바꿔서 1등에 도전해 볼까요? <strong>스티커 퍼즐 시작 →</strong></a></section></main>
 <footer>짝꿍문구 <a href="demo.mp4">시연 영상 ↗</a><a href="https://github.com/NLNH-ai/genrank-pairs">GitHub ↗</a></footer>
 <script type="application/json" id="orders">${JSON.stringify({...data,code}).replaceAll('<','\\u003c')}</script><script src="lunch.js"></script></body></html>`
}
