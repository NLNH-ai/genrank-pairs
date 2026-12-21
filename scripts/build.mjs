import {cp,copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import {build as bundle} from 'esbuild'
import {categories,preparePacks} from '../src/api.mjs'
import {examples} from './practice.mjs'
import {page} from './page.mjs'
import {spotlight,discovery} from '../src/rescue.mjs'
import {icon,mascot} from './art.mjs'
import {loadOrders} from './orders.mjs'
import {makeDeck,cardPage} from './cards.mjs'
import {lunchPage,snack} from './lunch-page.mjs'

const practice=process.argv.includes('--practice')
const local=process.argv.includes('--live')
const out=practice?'preview':local?'live':'dist'
const origin=practice||local?'http://127.0.0.1:4717':process.env.SITE_URL?.replace(/\/+$/,'')
async function build(){
 let packs,status='ok'
 if(practice) packs=examples()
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
 if(!practice&&!local){
   await copyFile('media/demo.mp4',out+'/demo.mp4')
   await writeFile(out+'/.nojekyll','')
 }
 await bundle({entryPoints:['public/app.mjs'],outfile:out+'/game.js',bundle:true,format:'iife',target:'es2020'})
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
   const orders=await loadOrders(packs.food.week,process.env.GENRANK_API_KEY)
   paths.unshift('lunch.html')
   await bundle({entryPoints:['public/lunch.mjs'],outfile:out+'/lunch.js',bundle:true,format:'iife',target:'es2020'})
   await copyFile('public/lunch.css',out+'/lunch.css')
   await writeFile(out+'/lunch.html',lunchPage(orders,origin))
   await bundle({entryPoints:['public/deck.mjs'],outfile:out+'/deck.js',bundle:true,format:'iife',target:'es2020'})
   await copyFile('public/cards.css',out+'/cards.css')
   for(const theme of ['film','play']){
     const deck=await makeDeck(theme,packs.food.week,process.env.GENRANK_API_KEY)
     for(const [i,card] of deck.cards.entries()){
       const name=theme+'-card-'+i
       const path=i?name+'.html':theme==='film'?'':'games.html'
       paths.unshift(path)
       await writeFile(out+'/'+(path||'index.html'),cardPage(deck,origin,i))
       const graphic=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#ffce3c"/><rect x="40" y="40" width="1120" height="550" rx="38" stroke="#202923" stroke-width="6" fill="#fffefa"/><g font-family="Malgun Gothic, sans-serif" font-weight="bold" fill="#005644"><text x="100" y="153" font-size="42">짝꿍문구 · 60초 금지어 대결</text><text x="95" y="308" font-size="84">${card.name}</text><text x="100" y="426" fill="#bd301b" font-size="50">${card.terms.map(t=>t.word).join('  ×  ')}</text><text x="100" y="528" font-size="39">세 단어를 빼고 설명할 수 있어요?</text></g><svg x="835" y="70" width="265" height="250">${mascot(theme==='film'?0:4)}</svg></svg>`
       await sharp(Buffer.from(graphic)).png().toFile(out+'/'+name+'.png')
     }
   }
   const poster=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#fcf3dc"/><g font-family="Malgun Gothic, sans-serif" font-weight="bold" fill="#005a46"><text x="70" y="110" font-size="44">짝꿍문구 · LUNCH CLUB</text><text x="62" y="234" font-size="76" fill="#b92c1d">내 점심 짝꿍은 어떤 AI일까?</text></g>${[0,1,2].map(i=>snack(i).replace('<svg ',`<svg x="${80+360*i}" y="270" width="295" height="285" `)).join('')}</svg>`
   await sharp(Buffer.from(poster)).png().toFile(out+'/lunch.png')
 }
 await writeFile(out+'/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+origin+'/'+p+'</loc></url>').join('')+'</urlset>')
 await writeFile(out+'/robots.txt',practice||local?'User-agent: *\nDisallow: /':'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml')
 console.log(paths.length+' pages · '+out+' · '+packs.food.week)
}
build().catch(error=>{console.error('빌드 중단 — '+error.message);process.exitCode=1})
