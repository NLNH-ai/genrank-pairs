import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lineup,score,compare,challenge} from '../src/matinee.mjs'
import {loadMatinee} from '../scripts/matinee.mjs'

const published=JSON.parse(readFileSync('examples/matinee.json','utf8'))
const [family,horror,board,school]=published.levels
const week='2026-12-27'
const rows=Array.from({length:6},(_,i)=>family.items.filter(t=>t.mask&(1<<i)).map(t=>t.name))
const read=async()=>null
const write=async()=>{}
const offline=async()=>assert.fail('외부 호출 금지')

test('a perfect single-week trio differs from the only three-week maximum',()=>{
 const {prior}=JSON.parse(readFileSync('examples/rewind.json','utf8'))
 const weeks=[{masks:family.items.map(i=>i.mask)},...prior]
 assert.equal(compare(weeks,[3,5,7]).total,10)
 assert.equal(compare(weeks,[0,1,2]).total,16)
 assert.equal(compare(weeks,[0,1,7]).total,17)
 assert.deepEqual(challenge(weeks),{best:17,winners:1})
 assert.deepEqual(challenge([{masks:[0,1,2,4,4]}]),{best:3,winners:2})
 assert.throws(()=>compare(weeks,[10]))
})

test('each answer is one seat, not every occurrence of a name',()=>{
 const select=(...ids)=>score(ids.map(i=>family.items[i]))
 assert.deepEqual(score([]),{mask:0,filled:0,overlap:0,perfect:false})
 assert.deepEqual(select(0,1,2),{mask:47,filled:5,overlap:4,perfect:false})
 assert.deepEqual(select(0,1,7),{mask:63,filled:6,overlap:2,perfect:false})
 assert.deepEqual(select(3,5,7),{mask:63,filled:6,overlap:0,perfect:true})
 for(const mask of [0,'3',1.5,64,-1])assert.throws(()=>score([{mask}]),/좌석/)
 const duplicated=rows.map(r=>r.concat(r))
 assert.deepEqual(lineup(duplicated,3).items,family.items)
})

test('the family surprise survives including singletons, but mandatory titles change',()=>{
 assert.equal(published.week,'2026-12-20')
 assert.deepEqual(published.levels.map(l=>l.id),['family','horror','board','school','five','brain'])
 assert.deepEqual([family.full,family.combos,family.perfect,family.required],[3,56,1,['담보']])
 assert.deepEqual(family.expanded,{names:33,combos:5456,full:19,perfect:1,required:[],withRequired:3})
 assert.equal(horror.full,11)
 assert.deepEqual([board.required,board.full,board.expanded.withRequired],[['다빈치 코드'],10,22])
 assert.deepEqual([school.full,school.combos,school.expanded.full,school.expanded.combos],[1,21,1,528])
 // Independently reconstruct responses from masks, then enumerate again.
 for(const l of published.levels){
   const data=Array.from({length:6},(_,i)=>l.items.filter(t=>t.mask&(1<<i)).map(t=>t.name))
   const compact=lineup(data,l.limit)
   assert.deepEqual(compact.items,l.items)
   for(const key of ['full','combos','perfect','required'])assert.deepEqual(compact[key],l[key])
   assert.ok(l.expanded.full>=l.full&&l.expanded.perfect>=l.perfect)
 }
})

test('insufficient, malformed, trivial and impossible puzzles cannot become a level',()=>{
 assert.equal(lineup(rows,1),null)
 assert.equal(lineup(rows.slice(1),3),null)
 for(const bad of [[],null,[null],[''],['<tag>'],['\n']])assert.equal(lineup([bad,...rows.slice(1)],3),null)
 assert.equal(lineup(rows.map(r=>['전체',...r]),3),null)
 assert.equal(lineup(rows.map(()=>['한 개']),2),null)
 assert.equal(lineup(rows.map((r,i)=>i===5?['한 번만']:r),3),null)
 assert.equal(lineup(rows.map((r,i)=>['A','B','C'].filter((_,k)=>k!==i)),2),null)
})

function api(url){
 const slug=new URL(url).pathname.split('/').at(-2)
 return {week_start:week,question:{slug,text:'테스트 질문'},responses:rows.map((items,i)=>({
   model_id:'m'+i,week_start:week,status:'ok',response_text:'NEVER_PUBLISH',
   entities:items.map(name=>({name}))
 }))}
}

test('pack only the measured name masks, writing the exact week for the next run',async()=>{
 assert.deepEqual(await loadMatinee(published.week,null,{request:offline}),published)
 const cache=new Map(),urls=[]
 const opts={
   read:async path=>cache.get(path),
   write:async(path,data)=>cache.set(path,data),
   request:async(url,options)=>{
     urls.push(url)
     assert.equal(options.headers.Authorization,'Bearer FAKE')
     assert.equal(options.redirect,'error')
     assert.ok(options.signal instanceof AbortSignal)
     const data=api(url)
     data.responses.push({model_id:'failed',status:'failed',entities:[{name:'NEVER_PUBLISH'}]})
     return Response.json(data)
   }
 }
 const fresh=await loadMatinee(week,'FAKE',opts)
 assert.equal(fresh.week,week)
 assert.equal(new Set(urls).size,6)
 assert.ok(urls.every(url=>url.endsWith('/results?language=ko&week='+week)))
 assert.equal(fresh.levels[0].full,3)
 assert.doesNotMatch(JSON.stringify(fresh),/NEVER_PUBLISH|FAKE|model_id|responses|entities/)
 assert.deepEqual(await loadMatinee(week,null,{...opts,request:offline}),fresh)
})

test('existing question rows are reused only for the requested week',async()=>{
 const saved=published.levels.map(l=>({week,slug:l.slug,text:l.question,responses:rows.map(names=>({names}))}))
 const pack=await loadMatinee(week,null,{write,request:offline,read:async file=>{
   if(!file.includes('/word-'))throw Error('missing file')
   return JSON.stringify(saved)
 }})
 assert.equal(pack.levels[0].question,family.question)
 assert.equal(pack.levels[0].items[1].mask,42)
})

test('wrong week, failed requests and duplicate channels cannot create a partial release',async()=>{
 const load=request=>loadMatinee(week,'FAKE',{read,write:offline,request})
 for(const day of ['2026-02-30','2026-01','bad'])await assert.rejects(loadMatinee(day,null,{read,write,request:offline}),/주차/)
 await assert.rejects(loadMatinee(week,null,{read,write,request:offline}),/키가/)
 await assert.rejects(load(async()=>{throw Error('FAKE')}),/네트워크 오류$/)
 await assert.rejects(load(async()=>new Response(null,{status:403})),/오류 403/)
 await assert.rejects(load(async()=>new Response('FAKE')),/읽을 수/)
 const update=mutate=>load(async url=>{
   const data=api(url)
   mutate(data)
   return Response.json(data)
 })
 await assert.rejects(update(data=>data.week_start='2026-01-01'),/다릅니다/)
 await assert.rejects(update(data=>data.question.text=''),/비어/)
 await assert.rejects(update(data=>data.responses[0].model_id='m1'),/채널/)
 await assert.rejects(update(data=>data.responses.pop()),/완성 가능/)
})
