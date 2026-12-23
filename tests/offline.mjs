import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {serve} from '../scripts/serve.mjs'

const data=await readFile('examples/published.json','utf8')
assert.doesNotMatch(data,/grk_|"response_text"|"body"|"responses"|"api_key"|authorization/i)
const {sets}=JSON.parse(data)
const server=serve('showcase/offline',0)
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
try{
 async function get(path){
   const r=await fetch(base+path,{redirect:'error'})
   assert.equal(r.status,200,path)
   return r
 }
 const home=await (await get('/')).text()
 assert.match(home,/id="choices"/)
 assert.match(home,/한 편만 같이/)
 const theater=await (await get('/theater.html')).text()
 assert.match(theater,/id="bill"/)
 assert.match(theater,/빈자리 극장/)
 assert.match(theater,/rel="canonical" href="[^"]+\/theater\.html"/)
 assert.doesNotMatch(home,/연습용 가상 데이터/)
 const film=await (await get('/film-card-0.html')).text()
 assert.match(film,/id="write"/)
 assert.match(film,/id="deck"/)
 assert.ok(film.includes(sets.film.cards[0].name))
 assert.doesNotMatch(film,/연습용 가상 데이터/)
 const notes=await (await get('/note.html')).text()
 const playable=JSON.parse(notes.match(/<script type="application\/json" id="sets">(.+?)<\/script>/)[1])
 for(const theme of ['film','play'])assert.deepEqual(playable[theme].cards,sets[theme].cards)
 assert.equal((await (await get('/measurement.txt')).json()).week,sets.film.week)
 const sitemap=await (await get('/sitemap.xml')).text()
 const paths=new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname))
 const links=new Set()
 for(const path of paths){
   const page=await (await get(path)).text()
   for(const [,href] of page.matchAll(/(?:href|src)="([^"]*)"/g)){
     const url=new URL(href,base+path)
     if(url.origin===base&&!paths.has(url.pathname))links.add(url.pathname)
   }
 }
 for(const path of links)await (await get(path)).arrayBuffer()
 for(const path of ['/','/theater.html','/horror.html','/film-card-0.html','/games.html','/lunch.html','/eraser.html','/sticker.html','/category-film.html','/category-play.html'])assert.ok(paths.has(path),path)
 for(const path of ['/.env.local','/.cache/packs.json','/examples/published.json'])assert.equal((await fetch(base+path)).status,404)
 console.log(paths.size,'offline routes and',links.size,'linked files OK')
}finally{server.close()}
