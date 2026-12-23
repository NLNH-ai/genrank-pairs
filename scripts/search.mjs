import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
import {categories} from '../src/api.mjs'
import {mascot} from './art.mjs'

const site='https://www.genrank.com/ko-kr/'
export const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const cardLink=(theme,i)=>i?theme+'-card-'+i+'.html':theme==='film'?'index.html':'games.html'
const words=variant=>variant.terms.map(t=>t.word).join(' · ')

// Derive only counts per question. Never publish the original response bodies.
export function questionStats(cards,questions){
 return questions.map(({slug,text,responses})=>{
   const rows=cards.map(({name,terms,focus},i)=>{
     const named=responses.filter(r=>r.names.includes(name))
     const other=responses.filter(r=>!r.names.includes(name))
     const hits=(group,list)=>group.filter(r=>list.some(t=>r.body.includes(t.word))).length
     const outside=hits(other,terms)
     return {i,n:named.length,hit:hits(named,terms),outside,drop:focus?outside-hits(other,focus.terms):0}
   })
   const example=rows.filter(r=>r.drop>0).sort((a,b)=>b.drop-a.drop)[0]
   return {slug,text,total:responses.length,items:rows.filter(r=>r.n),example}
 })
}

function highlight(deck,q){
 const row=q.example
 if(!row)return ''
 const c=deck.cards[row.i],n=q.total-row.n
 return `<section class="slip"><small>헷갈리는 단서 · ${c.name}</small>
 <h2>이름이 빠져도 <em>${row.outside}개</em>나 걸려요</h2>
 <p>추출된 이름 목록에 ‘${c.name}’ 항목이 없는 답변 ${n}개에서 두 조합을 비교했어요. 세 단어 중 하나만 나와도 한 건으로 세요.</p>
 <div>기본　${words(c)} <b>${row.outside} / ${n}</b></div>
 <div>구별　${words(c.focus)} <b>${row.outside-row.drop} / ${n}</b></div>
 <p>이번 주 전체 질문에서 이 이름이 추출된 답변 ${c.total}개 중에는 두 조합 모두 ${c.covered}개에 걸려요.</p>
 <a href="${cardLink(deck.theme,row.i)}?mode=focus#cardSpace">${c.name} 구별 조합으로 쪽지 쓰기 →</a></section>`
}

function cover(label,heading,detail,week){
 const lines=Array.from(heading).slice(0,32).join('').match(/.{1,16}/gu)
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
 <rect width="1200" height="630" fill="#ffce3c"/><rect x="40" y="40" width="1120" height="550" rx="38" stroke="#202923" stroke-width="6" fill="#fffefa"/>
 <g font-family="Malgun Gothic, Noto Sans CJK KR, sans-serif" font-weight="bold" fill="#005644">
 <text x="90" y="140" font-size="40">짝꿍문구 · ${label}</text>
 ${lines.map((line,i)=>`<text x="86" y="${260+i*84}" fill="#202923" font-size="59">${esc(line)}</text>`).join('')}
 <text x="90" y="445" font-size="44" fill="#bc301c">${detail}</text>
 <text x="90" y="533" font-size="30">출처: GenRank.com · ${week} 시작 주</text></g>
 ${mascot(5).replace('<svg ','<svg x="851" y="335" width="245" height="214" ')}</svg>`
}

export function searchPages(deck,origin){
 const {theme,cards,week,questions,count}=deck
 const [label,category]=categories[theme]
 const categoryName='category-'+theme
 const paper=q=>'question-'+q.slug
 const strongest=[...questions].sort((a,b)=>(b.example?.drop||0)-(a.example?.drop||0))[0]
 const list=(items)=>`<ul>${items.map(({i,hit,n})=>`<li><a href="${cardLink(theme,i)}"><strong>${cards[i].name}</strong><small>${words(cards[i])}</small><b>${hit} / ${n}　→</b></a></li>`).join('')}</ul>`
 const guide='<p>이름이 추출된 답변 중 기본 금지어가 하나라도 나온 개수예요. 답변 전체에서 찾아 다른 대상을 설명한 말도 포함될 수 있어요. 카드 이름을 눌러 친구에게 문제를 내 보세요.</p>'
 function entry(q){
   const name=q?paper(q):categoryName
   const heading=q?q.text:label+' 금지어 모음'
   const detail=q?'답변 '+q.total+'개 · 관련 카드 '+q.items.length+'장':'질문 '+questions.length+'개 · 답변 '+count+'개 · 카드 '+cards.length+'장'
   const title=esc(heading)+' | 짝꿍문구 '+(q?label:'질문별 실험실')
   const url=origin+'/'+name
   const desc=esc(heading)+' · '+detail+'. '+(q?.example?'‘'+cards[q.example.i].name+'’ 카드의 금지어 조합을 바꾸면 다른 답변과 겹치는 건수가 '+q.example.drop+'개 줄어요.':'GenRank.com의 질문별로 금지어를 비교하고 한 줄 쪽지를 써 보세요.')
   const source=q?'q/'+q.slug:'c/'+category
   const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title}</title>
   <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${desc}">
   <link rel="canonical" href="${url}.html"><meta property="og:url" content="${url}.html">
   <meta property="og:type" content="website"><meta property="og:image" content="${url}.png">
   <meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
   <link rel="icon" href="flower.svg"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="search.css"></head>
   <body><header><a href="index.html">${mascot(2)}짝꿍문구</a>
   <a href="category-${q?theme:theme==='film'?'play':'film'}.html">${q?label:theme==='film'?'보드게임':'한국 영화'} 모음 →</a></header>
   <main><small>${detail}</small><h1>${esc(heading)}</h1>
   <div class="source"><a href="${site+source}">출처: GenRank.com · ${q?'질문 원문':label} ↗</a> · ${week} 시작 주</div>
   ${q?highlight(deck,q):`<h2>질문을 골라 보세요</h2>
   <ul>${questions.map(item=>`<li><a href="${paper(item)}.html"><strong>${esc(item.text)}</strong>
   <small>${item===strongest&&item.example?cards[item.example.i].name+' · 겹침 '+item.example.outside+' → '+(item.example.outside-item.example.drop)+'개　':''}답변 ${item.total}개</small><b>${item.items.length}장　→</b></a></li>`).join('')}</ul>`}
   <h2>${q?'이 질문에 나온 카드':label+' 전체 카드'}</h2>
   ${q&&!q.items.length?'<p>이 질문의 응답에서 이번 주 카드 이름이 추출되지 않았어요.</p>':guide+list(q?q.items:cards.map((c,i)=>({i,n:c.total,hit:c.covered})))}
   <p>GenRank.com에서 정상 처리된 답변 중 이름과 본문이 모두 있는 것만 셌어요. 겹침 비교는 같은 주 자료에서 차이가 가장 큰 예를 골랐어요. 다른 주에도 같은 결과가 나온다는 뜻은 아니에요.</p>
   <a href="${q?categoryName+'.html':cardLink(theme,0)}">${q?label+' 질문 전체 보기':'첫 쪽지 쓰기'} →</a></main></body></html>`
   return {name,html,svg:cover(label,heading,detail,week)}
 }
 return [entry(),...questions.map(entry)]
}

export async function publishSearch(deck,origin,out){
 const paths=[]
 for(const {name,html,svg} of searchPages(deck,origin)){
   await writeFile(out+'/'+name+'.html',html)
   await sharp(Buffer.from(svg)).png().toFile(out+'/'+name+'.png')
   paths.push(name+'.html')
 }
 return paths
}
