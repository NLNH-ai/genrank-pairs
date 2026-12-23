import {cp,copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {build as bundle} from 'esbuild'
import {categories,preparePacks} from '../src/api.mjs'
import {examples} from './practice.mjs'
import {page} from './page.mjs'
import {spotlight,discovery} from '../src/rescue.mjs'
import {icon,mascot} from './art.mjs'
import {inboxList} from '../src/inbox.mjs'
import {loadOrders} from './orders.mjs'
import {makeDeck,cardPage} from './cards.mjs'
import {caseList,caseFile,puzzle} from './cases.mjs'
import {lunchPage,snack} from './lunch-page.mjs'
import {publishSearch} from './search.mjs'
import {loadMatinee} from './matinee.mjs'
import {loadRewind} from './rewind.mjs'
import {loadArchive} from './archive.mjs'
import {theater,playbill,stageFile} from './theater.mjs'
import {audit,fullPool} from '../src/consensus.mjs'
import {marquee} from './duo.mjs'
import {premiere} from './premiere.mjs'
import {loadExtraFilms} from './extra-films.mjs'

const practice=process.argv.includes('--practice')
const offline=process.argv.includes('--offline')
const local=offline||process.argv.includes('--live')
const out=practice?'preview':offline?'showcase/offline':local?'live':'dist'
const origin=practice||local?'http://127.0.0.1:'+Number(process.env.PORT||4717):process.env.SITE_URL?.replace(/\/+$/,'')
async function build(){
 let packs,status='ok'
 const snapshot=offline?JSON.parse(await readFile('examples/published.json','utf8')):null
 if(practice) packs=examples()
 else if(offline){
   packs=snapshot.packs
   console.log('GenRank.com 공개 집계로 실행 · '+packs.food.week+' 시작 주 · API 호출 없음')
 }
 else{
   const cache=await readFile('.cache/packs.json','utf8').then(JSON.parse).catch(()=>({}))
   if(!process.env.GENRANK_API_KEY)throw Error('GenRank 키가 필요합니다. 연습판은 npm run practice로 만드세요.')
   if(!local&&!/^https:\/\/[a-z0-9.-]+(\/[a-zA-Z0-9_-]+)*$/.test(origin))throw Error('SITE_URL에 실제 https 배포 주소를 지정하세요.')
   const prepared=await preparePacks(process.env.GENRANK_API_KEY,cache)
   packs=prepared.packs
   status=prepared.status
   if(status!=='ok')console.warn('이전 측정 사용',status,packs.food.week)
   await mkdir('.cache',{recursive:true})
   await writeFile('.cache/packs.json',JSON.stringify(packs))
 }
 await mkdir(out,{recursive:true})
 await writeFile(out+'/measurement.txt',JSON.stringify({week:packs.food.week,status,count:Object.values(packs).reduce((n,p)=>n+p.boards.length,0)}))
 await copyFile('public/style.css',out+'/style.css')
 if(!practice&&(!local||offline)){
   await copyFile('media/demo.mp4',out+'/demo.mp4')
   if(!local)await writeFile(out+'/.nojekyll','')
 }
 await bundle({entryPoints:['public/sticker.mjs'],outfile:out+'/game.js',bundle:true,format:'iife',target:'es2020'})
 const font='node_modules/@fontsource/black-han-sans'
 await mkdir(out+'/type',{recursive:true})
 await Promise.all(['400.css','LICENSE','files'].map(f=>cp(font+'/'+f,out+'/type/'+f,{recursive:true})))
 await writeFile(out+'/flower.svg',icon)
 const paths=[]
 for(const [id,pack] of Object.entries(packs)){
   for(const [round] of pack.boards.entries()){
     const file=id+'-'+(round+1)+'.html'
     paths.push(file)
     await writeFile(out+'/'+file,page({id,pack,round,origin}))
   }
   const share=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
   <rect width="1200" height="630" fill="#00614f"/>
   <g font-family="Malgun Gothic, Noto Sans CJK KR, sans-serif" font-weight="bold">
   <text x="72" y="130" font-size="62" fill="#ffda4c">짝꿍문구 · ${categories[id][0]}</text>
   <text x="70" y="265" font-size="90" fill="white">AI가 같이 말한 짝은?</text>
   <text x="73" y="367" font-size="42" fill="white">스티커 6장으로 최고의 짝을 찾아요</text>
   <text x="74" y="548" font-size="29" fill="white">${practice?'연습용 가상 데이터':'출처: GenRank.com'}</text>
   </g>
   <svg x="650" y="355" width="260" height="250">${mascot(0)}</svg><svg x="878" y="324" width="261" height="262">${mascot(2)}</svg></svg>`
   await sharp(Buffer.from(share)).png().toFile(out+'/share-'+id+'.png')
 }
 const {index,traps}=spotlight(packs.food.boards)
 if(!practice&&discovery(packs.food.boards[index]).oneStep){
   paths.unshift('sticker.html')
   await writeFile(out+'/sticker.html',page({id:'food',pack:packs.food,round:index,origin,traps}))
 }else await copyFile(out+'/food-1.html',out+'/sticker.html')
 if(practice)await copyFile(out+'/food-1.html',out+'/index.html')
 else{
   const orders=offline?snapshot.orders:await loadOrders(packs.food.week,process.env.GENRANK_API_KEY)
   paths.unshift('lunch.html')
   await bundle({entryPoints:['public/lunch.mjs'],outfile:out+'/lunch.js',bundle:true,format:'iife',target:'es2020'})
   await copyFile('public/lunch.css',out+'/lunch.css')
   await writeFile(out+'/lunch.html',lunchPage(orders,origin))
   await bundle({entryPoints:['public/app.mjs'],outfile:out+'/deck.js',bundle:true,format:'iife',target:'es2020'})
   const styles=await Promise.all(['cards','cinema','detective'].map(name=>readFile('public/'+name+'.css','utf8')))
   await writeFile(out+'/cards.css',styles.join('\n'))
   await copyFile('public/search.css',out+'/search.css')
   const sets=offline?snapshot.sets:{}
   if(!offline)for(const theme of ['film','play'])sets[theme]=await makeDeck(theme,packs.food.week,process.env.GENRANK_API_KEY)
   const roster=Object.fromEntries(Object.entries(sets).map(([theme,data])=>[theme,data.cards.map(c=>c.name)]))
   sets.film.inbox=inboxList(sets.film.cards)
   for(const [theme,deck] of Object.entries(sets)){
     paths.push(...await publishSearch(deck,origin,out))
     for(const [i,card] of deck.cards.entries()){
       const name=theme+'-card-'+i
       const path=i||theme==='film'?name+'.html':'games.html'
       paths.unshift(path)
       await writeFile(out+'/'+(path||'index.html'),cardPage(deck,origin,i,roster,sets.film.inbox.length>0))
       const graphic=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#ffd148"/><rect x="40" y="40" width="1120" height="550" rx="38" stroke="#102f32" stroke-width="6" fill="#fffdf3"/><g font-family="Malgun Gothic, sans-serif" font-weight="bold" fill="#102f32"><text x="100" y="153" font-size="42">짝꿍문구 · 금지어 쪽지</text><text x="95" y="308" font-size="84">${card.name}</text><text x="100" y="426" fill="#b93827" font-size="50">${card.terms.map(t=>t.word).join('  ×  ')}</text><text x="100" y="528" font-size="39">내 힌트 한 단어가 친구의 금지어가 돼요.</text></g><svg x="835" y="70" width="265" height="250">${mascot(theme==='film'?0:4)}</svg></svg>`
       await sharp(Buffer.from(graphic)).png().toFile(out+'/'+name+'.png')
     }
   }
   const poster=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#fcf3dc"/><g font-family="Malgun Gothic, sans-serif" font-weight="bold" fill="#005a46"><text x="70" y="110" font-size="44">짝꿍문구 · LUNCH CLUB</text><text x="62" y="234" font-size="76" fill="#b92c1d">내 점심 짝꿍은 어떤 AI일까?</text></g>${[0,1,2].map(i=>snack(i).replace('<svg ',`<svg x="${80+360*i}" y="270" width="295" height="285" `)).join('')}</svg>`
   await sharp(Buffer.from(poster)).png().toFile(out+'/lunch.png')
   const cases=caseList(sets)
   if(!cases.length)throw Error('질문 두 개를 견줄 자료 부족')
   await bundle({entryPoints:['public/eraser.mjs'],outfile:out+'/eraser.js',bundle:true,format:'iife',target:'es2020'})
   await copyFile('public/eraser.css',out+'/eraser.css')
   for(const [i,c] of cases.entries()){
     paths.push(caseFile(i))
     await writeFile(out+'/'+caseFile(i),puzzle(cases,i,origin))
     const og=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#ffcc42"/><rect x="40" y="40" width="1120" height="550" rx="36" fill="#fff8e6" stroke="#202821" stroke-width="6"/><g font-family="Malgun Gothic,sans-serif" font-weight="bold" fill="#005644"><text x="100" y="160" font-size="44">짝꿍문구 · 질문 지우개 #${i+1}</text><text x="96" y="310" font-size="86">${c.name}</text><text x="96" y="412" fill="#bd341f" font-size="58">‘${c.clue.word}’ 단서로 질문 찾기</text><text x="100" y="520" font-size="38">같은 이름, 다른 두 질문 · 출처: GenRank.com</text></g><svg x="800" y="92" width="290" height="240">${mascot(1)}</svg></svg>`
     await sharp(Buffer.from(og)).png().toFile(out+'/case-'+i+'.png')
   }
   paths.push('note.html')
   await bundle({entryPoints:['public/note.mjs'],outfile:out+'/note.js',bundle:true,format:'iife',target:'es2020'})
   await writeFile(out+'/note.html',`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <title>짝꿍문구 | 친구가 보낸 한 줄 쪽지</title><meta name="description" content="친구가 세 단어를 피해 작성한 한 줄 힌트로 정답을 추리하세요.">
   <meta property="og:title" content="짝꿍문구 · 비밀 쪽지가 왔어요"><meta property="og:image" content="${origin}/flower.svg"><meta property="og:description" content="친구가 보낸 한 줄 힌트를 보고 정답을 맞혀 보세요.">
   <link rel="canonical" href="${origin}/note.html"><link rel="stylesheet" href="type/400.css"><link rel="stylesheet" href="cards.css"></head>
   <body class="receiver"><main class="envelope">
   <section id="fold" hidden><div class="paperFold" aria-hidden="true">${mascot(2)}</div><h1>정답을 가렸어요</h1><p>맞힐 사람에게 폰을 건네세요.</p><button id="openFold" class="start">내가 맞힐게요</button></section>
   <section id="opened" hidden>
   <div class="noteHead"><b id="topic">짝꿍문구</b><span>짝꿍문구</span></div><h1><span id="from">친구가 보낸</span> 한 줄 쪽지</h1><p id="clue"></p>
   <div id="picks" hidden role="group" aria-label="오늘의 영화 고르기"></div>
   <form id="guess" hidden><label for="answer">무엇을 설명했을까요?</label><div><input id="answer" maxlength="80" required><button class="ink">확인</button></div><button id="reveal" type="button">정답 공개</button></form>
   <h2 role="status" id="reply"></h2><p id="rulesNote"></p>
   <section id="reel" hidden><h2 id="reelTitle"></h2><ol id="frames"></ol>
   <button class="start" id="plan" hidden>둘이 볼 한 편 고르기</button>
   <button id="souvenir" hidden>세 컷 기념표 저장</button><p id="ticketError" role="status"></p></section>
   <section id="passOn" hidden><div class="passTitle">다음 금지어 <strong id="inherited"></strong><span id="leg"></span></div>
   <div id="matchReason"></div><a id="continue" class="start">이 단어로 답장 쓰기 →</a>
   <small>답장에는 새 힌트와 받은 단어, 직전 두 카드 번호가 담겨요.</small></section>
   <a href="film-card-0.html" class="start" id="back">나도 문제 내기 →</a>
   </section>
   <section id="ballot" hidden>
   <div class="noteHead"><b>짝꿍문구</b><button id="leavePlan">기념표로 돌아가기</button></div>
   <h1 id="step" tabindex="-1"></h1><p id="how"></p>
   <div id="veto"></div>
   <button id="handoff" class="start" hidden>두 번째 사람, 고르기</button>
   <section id="decision" hidden>
   <h2 id="winner"></h2><p id="why"></p>
   <div id="distribution"></div>
   <label for="when">약속 시간 <small>선택 · 한국 시간</small></label>
   <input id="when" type="datetime-local">
   <p id="invitation" aria-live="polite"></p>
   <button id="inviteCopy" class="start">약속 문구 복사</button>
   <textarea id="manualInvite" aria-label="직접 복사할 약속 문구" readonly hidden></textarea>
   <output id="copied" role="status"></output>
   <button id="replayPlan">다시 고르기</button>
   </section></section>
   <p class="attribution">출처 <a href="https://www.genrank.com/ko-kr/">GenRank.com ↗</a> · ${sets.film.week} 시작 주</p></main>
   <script type="application/json" id="sets">${JSON.stringify(sets).replaceAll('<','\\u003c')}</script><script src="note.js"></script></body></html>`)
 }
 if(!practice){
   const week=packs.food.week,key=process.env.GENRANK_API_KEY
   const pack=offline?JSON.parse(await readFile('examples/matinee.json','utf8')):await loadMatinee(week,key)
   const family=pack.levels.find(l=>l.id==='family')
   const rewind=!family?null:offline?JSON.parse(await readFile('examples/rewind.json','utf8')):await loadRewind(week,family,key)
   if(pack.week!==week)throw Error('극장과 쪽지 측정 주가 달라요.')
   const archive=offline?JSON.parse(await readFile('examples/archive.json','utf8')):await loadArchive(week,pack.levels,key)
   if(archive.week!==week)throw Error('영화 기록과 극장 주차가 달라요.')
   const extras=await loadExtraFilms(week,family,rewind,offline?null:key)
   const analysis=audit(family.items,rewind.prior)
   analysis.full=fullPool(family.items,extras)
   await bundle({entryPoints:['public/blind.mjs'],outfile:out+'/blind.js',bundle:true,format:'iife',target:'es2020'})
   await copyFile('public/blind.css',out+'/blind.css')
   await sharp(Buffer.from(marquee(analysis.hit,analysis.pairs))).png().toFile(out+'/premiere.png')
   await writeFile(out+'/index.html',premiere({week,level:family,prior:rewind.prior,extras,analysis,origin}))
   paths.push('')
   const releases=[{week:archive.previous.week,counts:archive.previousCounts},{week,counts:archive.counts}]
   await writeFile(out+'/weekly.txt',JSON.stringify({version:1,weeks:releases}))
   await bundle({entryPoints:['public/stage.mjs'],outfile:out+'/stage.js',bundle:true,format:'iife',target:'es2020'})
   const styles=await Promise.all(['stage','foyer','showtime'].map(name=>readFile('public/'+name+'.css','utf8')))
   await writeFile(out+'/stage.css',styles.join('\n'))
   for(const level of pack.levels){
     const file=stageFile(pack,level)
     paths.unshift(file)
     await writeFile(out+'/'+(file||'index.html'),theater(pack,level,origin,level===family?rewind:null,archive))
     await sharp(Buffer.from(playbill(level))).png().toFile(out+'/stage-'+level.id+'.png')
   }
   for(const level of archive.previous.levels){
     const file='previous-'+level.id+'.html'
     paths.push(file)
     await writeFile(out+'/'+file,theater(pack,level,origin,null,archive,true))
   }
   const versions=new Map()
   for(const asset of ['blind.css','blind.js','stage.css','stage.js','eraser.css','eraser.js','cards.css','search.css','deck.js','note.js','lunch.css','lunch.js','game.js','style.css']){
     versions.set(asset,createHash('sha256').update(await readFile(out+'/'+asset)).digest('hex').slice(0,12))
   }
   for(const path of paths){
     const file=out+'/'+(path||'index.html')
     const markup=await readFile(file,'utf8')
     await writeFile(file,markup.replace(/(href|src)="([a-z]+\.(?:css|js))"/g,(tag,attr,name)=>
       versions.has(name)?attr+'="'+name+'?v='+versions.get(name)+'"':tag))
   }
 }
 await writeFile(out+'/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+origin+'/'+p+'</loc></url>').join('')+'</urlset>')
 await writeFile(out+'/robots.txt',practice||local?'User-agent: *\nDisallow: /':'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml')
 console.log(paths.length+' pages · '+out+' · '+packs.food.week)
}
build().catch(error=>{console.error('빌드 중단 — '+error.message);process.exitCode=1})
