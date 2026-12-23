import {feature,comparison} from './insights.mjs'
import {mysteries} from '../src/eraser.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {createDeck,themes} from '../src/deck.mjs'
import {cardFile} from '../src/note.mjs'
import {categories} from '../src/api.mjs'
import {mascot} from './art.mjs'
import {questionStats,esc} from './search.mjs'
const slugs={
 film:['korean-films-all-time-ko','korean-movies-internationally-acclaimed-ko','film-korean-best-general',...[2,3,4,5,6].map(i=>'film-korean-best-general-'+i)],
 play:['board-games-families-kids-ko','baby-boardgames-best-general','baby-boardgames-best-toddler-boardgames-2','baby-boardgames-best-toddler-boardgames','board-games-offer-value-price-ko','baby-boardgames-transactional-toddler-boardgames','baby-boardgames-best-memory-games','baby-boardgames-best-educational-games']
}
export async function makeDeck(theme,week,key){
 const path='.cache/cards-v6-'+theme+'-'+week+'.json'
 const saved=await readFile(path,'utf8').then(JSON.parse).catch(()=>null)
 if(saved?.cards?.length&&saved.week===week&&saved.questions?.length===slugs[theme].length)return saved
 const previous=await readFile('.cache/word-'+categories[theme][1]+'.json','utf8').then(JSON.parse).catch(()=>null)
 const questions=[]
 for(const slug of slugs[theme]){
   const cached=Array.isArray(previous)&&previous.find(q=>q?.slug===slug&&q.week===week)
   if(typeof cached?.text==='string'&&cached.text.trim()&&Array.isArray(cached.responses)&&cached.responses.length&&
     cached.responses.every(row=>Array.isArray(row?.names)&&row.names.length&&typeof row.body==='string'&&row.body)){
     questions.push(cached)
     continue
   }
   const res=await fetch('https://www.genrank.com/api/v2/questions/'+slug+'/results?language=ko&week='+week,{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(12000)})
   if(!res.ok)throw Error('금지어 질문 응답 오류 '+res.status)
   const raw=await res.json()
   if(raw.question?.slug!==slug||raw.week_start!==week)throw Error('잘못된 질문 주차')
   const text=raw.question.text??raw.question.question??raw.question.title
   if(typeof text!=='string'||!text.trim())throw Error('질문 제목 누락')
   questions.push({slug,text,responses:raw.responses.filter(x=>x.status==='ok'&&x.entities.length&&x.response_text).map(x=>({names:x.entities.map(e=>e.name),body:x.response_text}))})
 }
 const cards=createDeck(theme,questions)
 if(cards.length<4)throw Error('카드에 쓸 근거 부족')
 const data={theme,week,cards,count:questions.reduce((n,q)=>n+q.responses.length,0),cases:mysteries(themes[theme].pool,questions),
   questions:questionStats(cards,questions)}
 await writeFile(path,JSON.stringify(data))
 return data
}
const site='https://www.genrank.com/ko-kr/'
export function cardPage({week,cards,theme,count,questions},origin,active,roster,hasMail){
 const label=themes[theme].label
 const filename=i=>cardFile(theme,i)
 const url=origin+'/'+filename(active)
 const card=cards[active]
 const discovery=feature(cards,filename,theme)
 const title='짝꿍문구 | '+label+' 금지어 쪽지 · '+card.name
 const description=card.name+' 설명하기. '+card.terms.map(t=>t.word).join(', ')+' 없이 한 줄을 보내세요. 친구가 맞히면 힌트 속 한 단어가 답장의 금지어가 돼요.'
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title}</title>
 <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="description" content="${description}">
 <meta name="theme-color" content="#e3f4ee"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/${theme}-card-${active}.png">
 ${origin.startsWith('https:')?'<link rel="canonical" href="'+url+'">':'<meta name="robots" content="noindex">'}
 <link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="cards.css"></head><body>
 <header><a class="logo" href="index.html">${mascot(2)}짝꿍문구</a><button id="help">놀이 방법</button><button class="ink" id="todayButton">오늘의 두 장</button></header>
 <div id="health" hidden><span role="status"></span><button id="retry">다시 확인</button></div>
 <main><section id="encore" hidden></section><div id="setup"><section class="pitch">
 <div class="intro">
 <h1 id="headline">내 힌트가<br><em>친구의 금지어!</em></h1>
 <p id="pitchLine">셋을 맞히고 둘이 ${theme==='film'?'볼 영화':'할 게임'} 하나를 정해요.</p>
 </div>
 <nav aria-label="출제 주제"><a href="${cardFile('film',0)}" ${theme==='film'?'aria-current="page"':''}>한국 영화</a><a href="games.html" ${theme==='play'?'aria-current="page"':''}>보드게임</a>
 ${hasMail?'<a id="mail" href="note.html#today">온 쪽지 풀기</a>':''}</nav>
 <form id="write"><label for="hint">정답과 금지어를 피해 한 줄</label><span id="counter">0 / 80</span>
 <div id="edits" hidden></div>
 <input id="hint" aria-label="정답과 금지어를 피해 한 줄" maxlength="80" required placeholder="친구에게 줄 힌트 6자 이상" autocomplete="off">
 <section id="route" aria-live="polite" hidden><b id="cut"></b><span id="target"></span><small id="proof"></small></section>
 <button class="start">쪽지 봉인하기</button>
 <a id="quickPick" hidden>이 힌트로 세 편 바로 고르기</a>
 <output id="notice" role="status"></output><div id="sealActions" hidden>
 <button type="button" class="ink" id="passPhone">가리고 폰 건네기</button>
 <button type="button" id="copyHint">링크 복사</button><button type="button" id="previewHint">미리 풀기</button></div>
 <input id="manual" readonly aria-label="복사할 주소" hidden>
 <button id="nextStep" type="button" hidden></button>
 <small>링크에 힌트와 직전 두 카드 번호가 담겨요. 개인정보는 빼 주세요.</small></form>
 </section>
 <div class="postcard"><section class="cardSpace" id="cardSpace"><div class="card">
 <div class="marquee">
 <div class="label">설명할 ${theme==='film'?'영화':'게임'} <small>${String(active+1).padStart(2,'0')} / ${cards.length}</small></div>
 <h2>${card.name}</h2>${ticketArt(theme)}</div><div class="ban">이 세 단어는 금지</div>
 <div id="words">${card.terms.map(t=>'<div class="word">'+t.word+'</div>').join('')}</div>
 <div id="carry" hidden>받은 금지어 <b id="extraWord"></b><span id="echo"></span></div>
 </div>
 <div class="arrows"><a href="${filename((active+cards.length-1)%cards.length)}" aria-label="이전 카드">‹</a><a href="${filename((active+1)%cards.length)}" aria-label="다음 카드">›</a></div>
 ${card.focus?'<div class="modes" role="group" aria-label="쪽지 금지어 조합"><button aria-pressed="true" id="regular">기본 조합</button><button aria-pressed="false" id="focus">구별 조합</button></div>':''}
 <a href="#lab" id="sourceLine">GenRank.com · AI 답변 ${card.covered}/${card.total}개 ↘</a></section>
 <a class="jump" href="#lab"><span>GenRank.com · </span>${discovery?(theme==='film'?'질문이 달라져도 이 단어가 통할까?':'다른 게임과 덜 겹치는 조합은?'):'금지어 실험실'} ↓</a></div></div>
 <section id="mission" tabindex="-1">
 <div class="dailyTasks"><h2>오늘의 두 장 <small id="pairCount"></small></h2>
 <p id="pairTip">오늘의 영화와 보드게임을 한 장씩 봉인하면 우표를 받아요.</p>
 <a id="filmTask" class="task" href="${cardFile('film',0)}"><span>한국 영화</span><b></b><strong>→</strong></a>
 <a id="playTask" class="task" href="games.html"><span>보드게임</span><b></b><strong>→</strong></a>
 </div>
 <div id="diary"><div class="bookHead"><strong>나의 우표첩</strong><span id="pairRun"></span></div>
 <div id="dates" aria-label="최근 7일 봉인 기록"></div>
 <div class="bookFoot"><span id="streak"></span><span id="tomorrow"></span></div>
 <button class="ink" hidden id="downloadStamp">오늘의 우표 저장</button>
 <small id="storageTip">기록은 이 기기에 남아요. 한국 시각 자정마다 새 카드가 열려요.</small></div>
 <template id="stampArt">${Array.from({length:7},(_,i)=>mascot(i)).join('')}</template>
 </section>
 <div class="otherModes">
 <div id="album"><span id="progress"></span><a id="nextBlank" href="${filename(active)}">다음 쪽지 →</a></div>
 <div class="teamRow"><button id="begin" class="start">모임에서 60초 팀 대결</button><button id="paper">A4 인쇄</button></div>
 <button id="retryMiss" hidden></button><p id="saved"></p></div>
 <section id="lab">
 <div class="byline"><a href="${site}c/${categories[theme][1]}">출처: GenRank.com · ${label} ↗</a> · ${week} 시작 주
 <button id="toDetective" type="button" hidden>금지어 탐정 풀기 ↓</button>
 <details><summary>${card.name} · 질문별 금지어 비교하기</summary>
 ${questions.filter(q=>card.sources.includes(q.slug)).map(q=>'<div><a href="question-'+q.slug+'.html">'+esc(q.text)+' →</a></div>').join('')}
${questions.filter(q=>q.example?.i===active&&!card.sources.includes(q.slug)).map(q=>'<div><a href="question-'+q.slug+'.html">이름 없이도 걸리는 질문 · '+esc(q.text)+' →</a></div>').join('')}
 <a href="category-${theme}.html">${label} 전체 금지어 모음 →</a></details></div>
 ${discovery}
 ${comparison(card)}
 <div class="explore"><small>금지어 실험실 · ${week} 시작 주</small>
 <p>이 주제 ${cards.length}장 중 ${cards.filter(c=>c.covered===c.total).length}장은 세 단어만으로 해당 이름이 나온 답변을 하나도 빠짐없이 짚었어요. <a href="${site}c/${categories[theme][1]}">출처: GenRank.com ↗</a></p>
 <h2><span id="modeLabel">기본</span> · AI 답변 ${card.total}개 중 <em id="coverage">${card.covered}개</em>에 걸려요.</h2>
 <p>${card.base<card.covered?'빈도순으로 고른 '+card.baseline.join(' · ')+'은 '+card.base+'개에만 들어 있어요. 겹치지 않는 답변까지 찾으면 '+card.covered+'개로 늘어요.':'이름이 나온 답변 전체에서 단어를 찾았어요. 같은 답변에 여러 단어가 있어도 한 번만 세요.'}</p>
 <div id="tokens">${card.terms.map((t,i)=>`<button data-i="${i}" aria-pressed="true">${t.word} · ${t.count}건</button>`).join('')}</div>
 <div id="marks" aria-hidden="true">${card.hits.map(hit=>'<i class="'+(hit?'hit':'')+'"></i>').join('')}</div>
 <p id="extra" role="status">금지어를 눌러 빼 보세요. 동그라미 하나가 답변 한 개예요.</p>
 <form id="practice"><label for="sentence">내 설명은 통과할까?</label><div><input id="sentence" maxlength="160" placeholder="정답을 말하지 않고 설명하기" required><button class="ink">검사</button></div><output id="verdict" role="status"></output></form>
 <p class="credit"><a href="${site}c/${categories[theme][1]}">출처: GenRank.com · ${label} ↗</a> · ${week} 시작 주</p>
 <details><summary>이 카드의 질문 원문과 계산 방법</summary>
 <p>이 주제의 질문 8개에서 이름이 추출된 정상 응답 ${count}개 중 ‘${card.name}’이 목록에 있는 ${card.total}개를 사용했어요. 미리 고른 연관어 사전에서 본문에 실제 등장한 단어로 세 단어 조합을 모두 만들고, 서로 다른 답변에 가장 많이 걸리는 조합을 골랐어요. 동률이면 기본은 빈도순으로 먼저 찾은 조합, 구별은 해당 이름이 없는 답변에서 가장 적게 걸린 조합을 써요.</p>
 <p>질문별 검증은 사전을 고정하고 질문 하나의 모든 답변을 뺀 뒤 빈도와 조합을 다시 계산해요. 남은 관련 답변이나 단어가 3개 미만이면 그 질문은 제외해요. 표본이 작고 한 답변에 여러 이름이 나올 수 있어요.</p>
 <p>답변 전체에서 글자 그대로 찾아요. 다른 대상을 설명한 부분도 포함되므로 사람이 그 말을 쓸 확률이나 난이도를 뜻하지 않아요. 문장 검사는 기기에서만 처리합니다.</p>
 ${card.sources.map((slug,i)=>'<a href="'+site+'q/'+slug+'">관련 질문 '+(i+1)+' ↗</a>').join(' · ')}</details></div></section>
 <section id="round" hidden tabindex="-1"></section>
 </main>
 <dialog id="rules"><h2>친구에게 쪽지 보내기</h2><p>정답과 세 금지어를 피해 힌트를 여섯 글자 이상 쓰세요. 쪽지를 봉인한 뒤 링크를 복사해 보내면 친구는 힌트만 보고 맞혀요. 링크에 힌트가 담기니 개인정보는 쓰지 마세요.</p>
 <h2>답장 릴레이</h2><p>정답을 맞히면 힌트 속 한글 2~4글자가 다음 금지어가 돼요. 다른 카드의 후보 단어와 겹치면 관련 AI 답변에서 그 표현이 나온 비율이 가장 높은 카드를 골라요. 겹치는 말이 없으면 다음 카드에 쓸 수 있는 표현을 넘겨요. 쓸 표현이 없거나 99번째면 새 쪽지를 시작하세요.</p>
 <h2>셋을 이으면 기념표 한 장</h2><p>답장 링크에는 직전에 맞힌 카드 번호를 두 개까지 남겨요. 세 번 이어 맞히면 최근 세 제목이 찍힌 기념표를 저장할 수 있어요. 이전 사람의 힌트 문장은 남지 않아요.</p>
 <h2>같이 볼 한 편 고르기</h2><p>나란히 있다면 봉인 후 ‘가리고 폰 건네기’를 누르세요. 맞힌 사람이 이어서 출제해요. 서로 다른 세 제목을 모으면 각자 하나씩 빼고 남은 작품을 만나요. 둘 다 같은 걸 빼면 이번 주 관련 질문에서 이름이 덜 나온 작품을, 횟수도 같으면 먼저 맞힌 작품을 골라요. 약속 시간과 초대 문구는 직접 공유할 수 있어요.</p>
 <h2>혼자서도 매일 한 판</h2><p>문구점에서 온 쪽지의 영화 제목을 맞히고 답장을 써 보세요. 오늘 지정된 영화와 보드게임 쪽지를 한 장씩 봉인하면 우표를 받아요. 한국 시각 자정에 새 카드가 열려요.</p>
 <h2>60초 팀 대결</h2><p>설명자 한 명만 화면을 보세요. 정답이나 금지어를 말하면 금지어, 친구가 맞히면 정답, 모르면 넘기기를 눌러요. 정답만 1점이에요.</p>
 <p>팀마다 같은 수의 카드를 받아요. 홀수로 남은 한 장은 쉬고, 다 쓴 팀은 일찍 끝나요. 대결과 A4 인쇄에는 기본 조합을 써요.</p><p>날짜 도장, 봉인한 카드 이름과 대결 기록은 이 기기에 남아요.</p><button class="start" id="close">알겠어요</button></dialog>
 <footer><a href="theater.html">빈자리 극장</a><a href="demo.mp4">시연 영상</a><a href="eraser.html">질문 지우개</a><a href="sticker.html">스티커 퍼즐</a><a href="lunch.html">점심 뽑기</a><a href="https://github.com/NLNH-ai/genrank-pairs">GitHub</a></footer>
 <div id="sheet">${cards.map(c=>`<section><b>짝꿍문구 · ${label}</b><h2>${c.name}</h2><p>아래 세 단어를 말하지 마세요</p>${c.terms.map(t=>'<strong>× '+t.word+'</strong>').join('')}<small>출처: GenRank.com · ${week} 시작 주</small></section>`).join('')}</div>
 <script id="deck" type="application/json">${JSON.stringify({cards,theme,week,active,roster}).replaceAll('<','\\u003c')}</script><script src="deck.js"></script></body></html>`
}

function ticketArt(theme){
 const film=theme==='film'
 return `<svg class="ticketArt" aria-hidden="true" viewBox="0 0 150 104" fill="none" stroke="#102f32" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
 <path d="M4 76h23M20 86h18M13 31h13M119 83l14 8M125 14v15m-7-7h14" />
 <path d="M15 55l3-8 3 8 8 3-8 3-3 8-3-8-8-3zM128 57l4-11 4 11 11 4-11 4-4 11-4-11-10-4z" fill="#fffdf3"/>
 <ellipse cx="78" cy="94" rx="43" ry="4" fill="#102f32"/>
 <g transform="rotate(-10 75 53)">
 ${film?`<rect x="35" y="36" width="80" height="51" rx="8" fill="#fffdf3"/>
 <path d="M35 37h80v13H35z" fill="#102f32"/><path d="M44 47l8-9m13 9 8-9m13 9 8-9m12 9 6-8" stroke="#fffdf3" stroke-width="6"/>
 <g transform="rotate(-14 37 35)"><rect x="34" y="22" width="81" height="14" rx="3" fill="#e5654a"/><path d="M49 25l7 8m13-8 7 8m13-8 7 8" stroke="#fffdf3" stroke-width="6"/></g>
 <circle cx="41" cy="35" r="4" fill="#ffd148"/>`:`<rect x="36" y="15" width="78" height="72" rx="14" fill="#fffdf3"/>
 <path d="M37 48h76" /><g fill="#102f32"><circle cx="51" cy="30" r="4"/><circle cx="75" cy="30" r="4"/><circle cx="99" cy="30" r="4"/></g>`}
 <path d="M36 65Q22 66 26 51M114 64q12 7 12-6" />
 <path d="M58 61v6m34-6v6m-22 2q5 8 11 0" stroke-width="4"/>
 <path d="M48 71h7m40 0h7" stroke="#e5654a" stroke-width="5"/>
 </g></svg>`
}
