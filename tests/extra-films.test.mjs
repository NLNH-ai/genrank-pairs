import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadExtraFilms} from '../scripts/extra-films.mjs'
import pack from '../examples/matinee.json' with {type:'json'}
import archive from '../examples/archive.json' with {type:'json'}
import rewind from '../examples/rewind.json' with {type:'json'}
import saved from '../examples/extra-films.json' with {type:'json'}

const {week,levels:[level]}=pack
const read=async()=>null
const noApi=async()=>assert.fail('외부 요청 금지')
const load=request=>loadExtraFilms(week,level,rewind,'FAKE',{request,read})

test('offline extra titles agree with both independent archives and include zeroes for the correct weeks',async()=>{
 const extra=await loadExtraFilms(week,level,rewind,null,{request:noApi})
 assert.equal(extra.length,39)
 assert.equal(new Set(extra.map(t=>t.name)).size,39)
 assert.ok(extra.every(t=>!rewind.names.includes(t.name)))
 assert.deepEqual(extra.find(t=>t.name==='웰컴 투 동막골'),{name:'웰컴 투 동막골',mask:4,count:1,prior:[0,0]})
 assert.equal(extra.find(t=>t.name==='엑시트').count,0)
 const all=[...level.items.map((t,i)=>({...t,prior:rewind.prior.map(r=>r.masks[i])})),...extra]
 const counts=index=>Object.fromEntries(all.map(t=>[t.name,[t.mask,...t.prior][index].toString(2).split('1').length-1]).filter(([,n])=>n))
 assert.deepEqual(counts(0),archive.counts.family)
 assert.deepEqual(counts(1),archive.previousCounts.family)
 assert.equal(Object.keys(counts(2)).length,25)
 assert.doesNotMatch(JSON.stringify(saved),/model_id|response_text|grk_|bearer |entities|api_key/i)
})

// Reconstruct six synthetic replies to test conversion, without storing or
// requesting any raw text, service names or model identifiers in the data.
function mock(url){
 const week=new URL(url).searchParams.get('week')
 const col=saved.weeks.indexOf(week)
 const responses=Array.from({length:6},(_,i)=>{
   const names=Object.entries(saved.films).filter(([,m])=>m[col]&(1<<i)).map(([name])=>({name}))
   return {model_id:'mock'+i,week_start:week,status:'ok',response_text:'PRIVATE',entities:[...names,names[0]]}
 })
 return {week_start:week,question:{slug:level.slug,text:level.question},responses}
}

test('fresh measurements deduplicate within an answer, verify alignment and discard unrelated fields',async()=>{
 const weeks=[]
 const request=async(url,options)=>{
   assert.equal(options.headers.Authorization,'Bearer FAKE')
   assert.equal(options.redirect,'error')
   assert.ok(options.signal instanceof AbortSignal)
   assert.equal(new URL(url).pathname,'/api/v2/questions/film-korean-best-general-6/results')
   weeks.push(new URL(url).searchParams.get('week'))
   return Response.json(mock(url))
 }
 let captured
 const result=await loadExtraFilms(week,level,rewind,'FAKE',{read,request,snapshot:table=>{captured=table}})
 assert.deepEqual(weeks,saved.weeks)
 assert.deepEqual(captured,saved)
 assert.deepEqual(result,await loadExtraFilms(week,level,rewind,null,{request:noApi}))
 assert.doesNotMatch(JSON.stringify(captured),/PRIVATE|FAKE|model_id|responses|entities/)
})

test('missing, mismatched, unsafe or stale data never yields a partial extra ballot',async()=>{
 await assert.rejects(loadExtraFilms(week,level,rewind,null,{read,request:noApi}),/키가/)
 await assert.rejects(loadExtraFilms(week,level,{...rewind,prior:[]},null,{request:noApi}),/3주/)
 await assert.rejects(loadExtraFilms(week,{...level,slug:'other'},rewind,'FAKE',{request:noApi}),/3주/)
 await assert.rejects(load(async()=>{throw Error('KEY REVEALED')}),/네트워크 오류$/)
 await assert.rejects(load(async()=>new Response(null,{status:403})),/오류 403/)
 await assert.rejects(load(async()=>new Response('KEY REVEALED')),/읽을 수 없습니다/)
 await assert.rejects(load(async url=>{
   const data=mock(url)
   data.responses[1].model_id=data.responses[0].model_id
   return Response.json(data)
 }),/정상 답변/)
 const corrupt=modify=>{
   const data=structuredClone(saved)
   modify(data.films)
   return loadExtraFilms(week,level,rewind,null,{request:noApi,read:async()=>JSON.stringify(data)})
 }
 await assert.rejects(corrupt(f=>f['담보'][2]^=1),/위치가 다릅니다/)
 await assert.rejects(corrupt(f=>delete f['웰컴 투 동막골']),/위치가 다릅니다/)
 await assert.rejects(corrupt(f=>f['웰컴 투 동막골'][0]=3),/누락/)
 for(const row of [[0,0,0],[3,-1,0],[1.5,1,0],[64,1,0],[3,1],null])
   await assert.rejects(corrupt(f=>f['웰컴 투 동막골']=row),/확인/)
 await assert.rejects(corrupt(f=>f['<script>']=[1,2,3]),/확인/)
})
