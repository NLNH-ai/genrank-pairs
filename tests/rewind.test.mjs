import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {score} from '../src/matinee.mjs'
import {loadRewind} from '../scripts/rewind.mjs'

const {week,levels:[family]}=JSON.parse(readFileSync('examples/matinee.json','utf8'))
const published=JSON.parse(readFileSync('examples/rewind.json','utf8'))
const read=async()=>null
const offline=async()=>assert.fail('외부 호출 금지')

test('the same film selections have different coverage on the two preceding Sundays',async()=>{
 const pack=await loadRewind(week,family,null,{request:offline})
 assert.deepEqual(pack,published)
 assert.deepEqual(pack.prior.map(p=>p.week),['2026-12-13','2026-12-06'])
 const masks=[family.items.map(c=>c.mask),...pack.prior.map(p=>p.masks)]
 const coverage=ids=>masks.map(row=>score(ids.map(i=>({mask:row[i]})).filter(c=>c.mask)).filled)
 const perfect=['완득이','기적','담보'].map(n=>pack.names.indexOf(n))
 assert.deepEqual(coverage(perfect),[6,2,2])
 assert.deepEqual(coverage([0,1,2]),[5,5,6])
 for(const {masks} of pack.prior)assert.equal(masks[perfect[1]],masks[perfect[2]])
})

function api(url){
 const date=new URL(url).searchParams.get('week')
 return {week_start:date,question:{slug:family.slug,text:family.question},
   responses:Array.from({length:6},(_,i)=>({
     model_id:'m'+i,week_start:date,status:'ok',response_text:'NEVER_PUBLISH',
     entities:[{name:family.items[i].name},{name:family.items[i].name}]
   }))}
}

test('a new year keeps title order, counts duplicates once, and preserves missing films as zeros',async()=>{
 const urls=[]
 const request=async(url,options)=>{
   urls.push(url)
   assert.equal(options.headers.Authorization,'Bearer FAKE')
   assert.equal(options.redirect,'error')
   assert.ok(options.signal instanceof AbortSignal)
   return Response.json(api(url))
 }
 const pack=await loadRewind('2027-01-03',family,'FAKE',{read,request})
 assert.equal(urls.length,2)
 assert.deepEqual(pack.names,family.items.map(c=>c.name))
 assert.deepEqual(pack.prior,['2026-12-27','2026-12-20'].map(week=>({week,masks:[1,2,4,8,16,32,0,0]})))
 assert.doesNotMatch(JSON.stringify(pack),/NEVER_PUBLISH|FAKE|model_id|entities|response/)
})

test('invalid input and corrupt or incompatible cached masks cannot silently distort coverage',async()=>{
 const load=(date,level)=>loadRewind(date,level,null,{request:offline})
 for(const d of ['2026-02-30','bad'])await assert.rejects(load(d,family),/주차/)
 await assert.rejects(load(week,{...family,id:'other'}),/문제가/)
 await assert.rejects(load(week,{...family,items:[{},{}]}),/중복/)
 await assert.rejects(load(week,{...family,items:[...family.items].reverse()}),/키가/)
 for(const bad of [64,-1,3.5,'4']){
   const saved=structuredClone(published)
   saved.prior[0].masks[0]=bad
   await assert.rejects(loadRewind(week,family,null,{read:async()=>JSON.stringify(saved),request:offline}),/키가/)
 }
})

test('no partial results after API errors, different questions, or incomplete measurement',async()=>{
 const load=request=>loadRewind(week,family,'FAKE',{read,request})
 await assert.rejects(load(async()=>{throw Error('FAKE')}),/네트워크 오류$/)
 await assert.rejects(load(async()=>new Response(null,{status:403})),/오류 403/)
 await assert.rejects(load(async()=>new Response('FAKE')),/읽을 수/)
 const update=mutate=>load(async url=>{
   const data=api(url)
   if(data.week_start==='2026-12-06')mutate(data)
   return Response.json(data)
 })
 await assert.rejects(update(d=>d.week_start=week),/측정 주차/)
 await assert.rejects(update(d=>d.question.text='other'),/측정 주차/)
 await assert.rejects(update(d=>d.responses.pop()),/채널/)
 await assert.rejects(update(d=>d.responses[0].entities=[]),/채널/)
 await assert.rejects(update(d=>d.responses[0].model_id='m1'),/채널/)
 await assert.rejects(update(d=>d.responses[0].week_start=week),/채널/)
})
