import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {score} from '../src/matinee.mjs'
import {loadArchive,movieRows,tally} from '../scripts/archive.mjs'

const readExample=name=>JSON.parse(readFileSync('examples/'+name+'.json','utf8'))
const {week,levels}=readExample('matinee')
const [family,horror]=levels
const published=readExample('archive')
const rewind=readExample('rewind')
const [previous]=published.previous.levels
const read=async()=>null
const before='2026-12-27',next='2027-01-03'

test('two measured weeks match the rewind and the crossover is reproducible offline',async()=>{
 let called=false
 const archive=await loadArchive(week,levels,'FAKE',{request:async()=>{called=true}})
 assert.equal(called,false)
 assert.deepEqual(archive,published)
 const {counts,previousCounts}=archive
 assert.equal(archive.previous.week,rewind.prior[0].week)
 assert.deepEqual(archive.previous.levels.map(l=>l.id),['family'])
 assert.deepEqual([previous.combos,previous.full,previous.perfect,previous.required],[35,5,0,['수상한 그녀','극한직업']])
 const trio=previous.items.slice(0,3)
 assert.deepEqual(trio.map(c=>c.name),['수상한 그녀','극한직업','국제시장'])
 assert.equal(score(trio).filled,6)
 assert.equal(score(trio.map(c=>family.items.find(t=>c.name===t.name))).filled,3)
 rewind.names.forEach((name,i)=>{
   const mask=rewind.prior[0].masks[i]
   assert.equal(previousCounts.family[name]??0,mask?score([{mask}]).filled:0)
   if(previousCounts.family[name]>=2)assert.equal(previous.items.find(t=>t.name===name).mask,mask)
 })
 assert.equal(counts.family['7번방의 선물'],1)
 assert.equal(previousCounts.family['7번방의 선물'],3)
 assert.equal(counts.family['엑시트']??0,0)
 assert.equal(previousCounts.family['엑시트'],2)
 assert.equal(previousCounts.horror['곡성'],6)
 assert.equal(counts.horror['곡성'],5)
 assert.doesNotMatch(JSON.stringify(archive),/response_text|model_id|entities|responses|Bearer/)
})

// Synthetic singletons check counting and do not reconstruct any original text.
function names(level){
 const rows=Array.from({length:6},(_,i)=>level.items.filter(c=>c.mask&(1<<i)).map(c=>c.name))
 for(let i=level.items.length;i<level.expanded.names;i++)rows[i%6].push('한 번 '+i)
 return rows
}

function api(level=family,date=next){
 return {week_start:date,question:{slug:level.slug,text:level.question},
   responses:names(level).map((row,i)=>({status:'ok',week_start:date,model_id:'m'+i,
     entities:row.map(name=>({name})),response_text:'NEVER_PUBLISH'}))}
}

test('one count per response, exact names and exactly six distinct channels',()=>{
 const data=api()
 assert.deepEqual(movieRows(data,next,family),names(family))
 const rows=movieRows(data,next,family)
 rows[0].push('완득이','완득이','완득이 2')
 assert.equal(tally(rows)['완득이'],2)
 assert.equal(tally(rows)['완득이 2'],1)
 assert.equal(tally(null),null)
 assert.equal(tally(rows.slice(1)),null)
 assert.equal(movieRows(null,next),null)
 for(const mutate of [
   d=>d.week_start=week,d=>d.question.slug='other',d=>d.question.text+='?',
   d=>d.responses[0].week_start=before,d=>d.responses[0].model_id='m1',
   d=>d.responses[0].status='failed',d=>d.responses[1].entities=[],
   d=>d.responses[2].entities=[{name:'<tag>'}],d=>d.responses.pop()
 ]){
   const changed=api()
   mutate(changed)
   assert.equal(movieRows(changed,next,family),null)
 }
})

test('local rows and two API questions across a year boundary, including an unplayable week',async()=>{
 const local=[family,horror].map(l=>({slug:l.slug,text:l.question,week:next,
   responses:names(l).map(names=>({names,body:'NEVER_PUBLISH'}))}))
 const urls=[]
 const archive=await loadArchive(next,levels,'FAKE',{
   read:async file=>file.includes('/word-')?JSON.stringify(local):null,
   request:async(url,options)=>{
     urls.push(url)
     assert.equal(options.headers.Authorization,'Bearer FAKE')
     assert.equal(options.redirect,'error')
     assert.ok(options.signal instanceof AbortSignal)
     if(url.includes(family.slug))return Response.json(api(previous,before))
     const data=api(horror,before)
     for(const r of data.responses)r.entities.push({name:'곡성'})
     return Response.json(data)
   }
 })
 assert.equal(urls.length,2)
 assert.ok(urls.every(url=>url.endsWith('/results?language=ko&week='+before)))
 // Synthetic one-hit titles have different seats from the measured release.
 assert.equal(archive.previous.week,before)
 assert.deepEqual(archive.previous.levels.map(l=>l.id),['family'])
 assert.deepEqual(archive.previous.levels[0].items,previous.items)
 assert.equal(archive.previous.levels[0].full,previous.full)
 assert.equal(archive.previous.levels[0].expanded.combos,previous.expanded.combos)
 assert.equal(archive.counts.family['담보'],2)
 assert.equal(archive.previousCounts.horror['곡성'],6)
 assert.doesNotMatch(JSON.stringify(archive),/FAKE|NEVER_PUBLISH|model_id|entities|responses/)
})

test('unknown weeks or missing channels disable only the affected dictionaries',async()=>{
 const result=await loadArchive(next,levels,'FAKE',{read,request:async url=>{
   if(url.includes(family.slug)){
     if(url.endsWith(before))throw Error('FAKE')
     return Response.json(api())
   }
   if(url.endsWith(next))return new Response(null,{status:429})
   return Response.json(api(horror,before))
 }})
 assert.deepEqual(Object.keys(result.counts),['family'])
 assert.deepEqual(Object.keys(result.previousCounts),['horror'])
 assert.deepEqual(result.previous.levels.map(l=>l.id),['horror'])
 const bad=await loadArchive(next,[family],'FAKE',{read,request:async url=>{
   const data=api(family,url.endsWith(before)?before:next)
   if(url.endsWith(before))data.responses.pop()
   else data.responses[0].entities.push({name:'추가'})
   return Response.json(data)
 }})
 assert.deepEqual(bad,{week:next,counts:{},previousCounts:{},previous:{week:before,levels:[]}})
})

test('mismatched question or corrupted counts cannot pass as a cached comparison',async()=>{
 const saved=structuredClone(published)
 saved.previousCounts.family['담보']=7
 const out=await loadArchive(week,[family,{...horror,question:'다른 질문'}],null,{read:async path=>{
   if(path.includes('/archive'))return JSON.stringify(saved)
   if(path.includes('/matinee'))return JSON.stringify({week,levels})
   throw Error('missing')
 }})
 assert.deepEqual(out.previousCounts,{})
 assert.deepEqual(out.counts,{})
 await assert.rejects(loadArchive('2026-02-30',levels,null),/주차/)
 await assert.rejects(loadArchive(next,null,null),/목록/)
})
