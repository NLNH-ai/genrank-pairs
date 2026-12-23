// Refresh only after validating a public build. No .cache or environment reads.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {categories} from '../src/api.mjs'

async function readBlock(file,id){
 const html=await readFile('dist/'+file+'.html','utf8')
 const start='<script type="application/json" id="'+id+'">'
 const block=html.split(start)[1]?.split('</script>')[0]
 assert.ok(block,file+' 공개 집계가 없습니다')
 return JSON.parse(block)
}

const {week,status,count}=JSON.parse(await readFile('dist/measurement.txt','utf8'))
assert.equal(status,'ok')
const sets=await readBlock('note','sets')
delete sets.film.inbox
for(const deck of Object.values(sets)){
 assert.equal(deck.week,week)
 assert.ok(deck.questions.length&&deck.cards.length)
}
const {models,questions,weeks}=await readBlock('lunch','orders')
assert.equal(weeks[0].week,week)
const packs={}
const sitemap=await readFile('dist/sitemap.xml','utf8')
for(const id of Object.keys(categories)){
 const files=[...sitemap.matchAll(new RegExp('/('+id+'-\\d+)\\.html</loc>','g'))]
 assert.ok(files.length)
 const boards=[]
 let from
 for(const [,name] of files){
   const data=await readBlock(name,'data')
   assert.equal(data.id,id)
   assert.equal(data.week,week)
   assert.equal(data.round,boards.length)
   from=data.date.slice(0,10)
   boards.push(data.board)
 }
 packs[id]={week,from,boards}
}
assert.equal(Object.values(packs).reduce((n,p)=>n+p.boards.length,0),count)
const payload=JSON.stringify({packs,sets,orders:{models,questions,weeks}})
if(/grk_|"responses?"|"response_text"|"body"|"api_key"|authorization/i.test(payload))throw Error('공개 집계 외 필드 감지')
await mkdir('examples',{recursive:true})
await writeFile('examples/published.json',payload+'\n')
console.log('공개 집계 저장',week)
