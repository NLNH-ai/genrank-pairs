import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {weeklyFeed} from '../scripts/weekly-feed.mjs'
import {runWeekly} from '../scripts/weekly.mjs'
import pack from '../examples/matinee.json' with {type:'json'}
import archive from '../examples/archive.json' with {type:'json'}

const key='grk_TEST_PRIVATE'
const source=JSON.stringify({version:1,weeks:[
 {week:archive.previous.week,counts:archive.previousCounts},
 {week:archive.week,counts:archive.counts}
]})
const upcoming='2026-12-27'
const start='a'.repeat(40),end='b'.repeat(40)
const remote='https://github.com/NLNH-ai/genrank-pairs.git'

function mockApi(dates=[upcoming],mutate=()=>{}){
 const hits=[]
 const request=async(href,options)=>{
   const url=new URL(href)
   hits.push(url)
   assert.equal(url.origin,'https://www.genrank.com')
   assert.equal(url.searchParams.get('language'),'ko')
   assert.equal(options.headers.Authorization,'Bearer '+key)
   assert.equal(options.redirect,'error')
   assert.ok(options.signal instanceof AbortSignal)
   if(url.pathname==='/api/v2/runs'){
     const runs=dates.map(week_start=>({week_start,status:'completed'}))
     runs.push({week_start:'2030-01-06',status:'running'})
     return Response.json({runs})
   }
   const level=pack.levels.find(l=>url.pathname==='/api/v2/questions/'+l.slug+'/results')
   const week_start=url.searchParams.get('week')
   const data={week_start,question:{slug:level.slug,text:level.question},
     responses:Array.from({length:6},(_,i)=>({
       status:'ok',week_start,model_id:'channel-'+i,response_text:'PRIVATE ANSWER',
       entities:[{name:'기적'},{name:'기적'},{name:'제목 '+i}]
     }))}
   mutate(data,level)
   return Response.json(data)
 }
 return {request,hits}
}

test('same run does not refetch existing measurements or emit a change',async()=>{
 const {request,hits}=mockApi([archive.week,archive.previous.week,'2026-12-06'])
 const result=await weeklyFeed(source,key,request)
 assert.equal(hits.length,1)
 assert.deepEqual(result,{feed:JSON.parse(source),missing:[],changed:false})
})

test('backfill completed runs once, preserve history and cap to twelve measured weeks',async()=>{
 const dates=Array.from({length:14},(_,i)=>new Date(Date.parse(upcoming)+604800000*i).toISOString().slice(0,10))
 const {request,hits}=mockApi([...dates].reverse().concat(dates))
 const {feed,changed}=await weeklyFeed(source,key,request)
 assert.ok(changed)
 assert.deepEqual(feed.weeks.map(r=>r.week),dates.slice(-12))
 assert.equal(hits.length,25)
 assert.equal(feed.weeks.at(-1).counts.family['기적'],6)
 assert.equal(feed.weeks.at(-1).counts.horror['제목 2'],1)
 assert.doesNotMatch(JSON.stringify(feed),/channel|PRIVATE|response|entities|grk_/)
})

test('invalid measurements are absent, never a zero, and the next run repairs only the missing question',async()=>{
 for(const corrupt of [d=>d.responses.pop(),d=>d.question.text+='?',d=>d.week_start=archive.week,
   d=>d.responses[1].model_id='channel-0',d=>d.responses[0].entities[0].name=key]){
   const {request}=mockApi([upcoming],(row,l)=>{if(l.id==='family')corrupt(row)})
   const {feed,missing}=await weeklyFeed(source,key,request)
   assert.deepEqual(missing,[upcoming+' family'])
   assert.deepEqual(Object.keys(feed.weeks.at(-1).counts),['horror'])
   const retry=mockApi()
   const result=await weeklyFeed(JSON.stringify(feed),key,retry.request)
   assert.equal(retry.hits.length,2)
   assert.equal(result.feed.weeks.at(-1).counts.family['기적'],6)
 }
 const allMissing=mockApi([upcoming],row=>row.responses=[])
 assert.equal((await weeklyFeed(source,key,allMissing.request)).changed,false)
})

test('unreadable source, rollback and API failures cannot produce replacements or leak keys',async()=>{
 await assert.rejects(weeklyFeed(source,''),/API_KEY/)
 for(const invalid of ['{','[]','{"version":1,"weeks":[]}',source.replace('"family"','"bogus"'),
   source.replace('2026-12-20','2026-12-13'),source.replace('2026-12-13','2026-13-66')]){
   await assert.rejects(weeklyFeed(invalid,key),/weekly.txt/)
 }
 for(const request of [mockApi([]).request,mockApi([archive.previous.week]).request,
   async()=>Response.json(null),async()=>{throw Error(key)},async()=>new Response(key),
   async()=>new Response(key,{status:403})]){
   await assert.rejects(weeklyFeed(source,key,request),err=>!err.message.includes(key))
 }
})

// Deliberately fake the entire Git boundary, including all writes.
function repository({url=remote,moved=false,extra=false,missing=false,wrongHead=false}={}){
 const calls=[]
 let checked=0
 function git(args,options={}){
   calls.push({args,options})
   switch(args[0]){
    case 'rev-parse':return ''
    case 'remote':return url
    case 'ls-remote':
     checked++
     return ((moved&&checked===2||checked===3&&!wrongHead)?end:start)+'\trefs/heads/gh-pages'
    case 'fetch':return ''
    case 'ls-tree':return missing?'':'100644 blob '+start+'\tweekly.txt'
    case 'show':return source
    case 'diff-tree':return extra?'weekly.txt\ndemo.mp4':'weekly.txt'
    case 'commit-tree':return end
    case 'hash-object':case 'write-tree':return 'c'.repeat(40)
    case 'read-tree':case 'update-index':case 'push':return ''
    default:throw Error('Unexpected git command')
   }
 }
 return {calls,git}
}

test('default dry run, local rehearsal and an up-to-date publisher never write or push',async()=>{
 for(const args of [[],['--check-local'],['--publish']]){
   const {git,calls}=repository()
   const {request}=mockApi(args.includes('--publish')?[archive.week]:[upcoming])
   const line=await runWeekly(args,{key,request,git,read:()=>source})
   assert.match(line,/변경 없음|배포 생략/)
   assert.equal(calls.some(c=>c.args[0]==='fetch'),!args.includes('--check-local'))
   assert.ok(!calls.some(c=>['read-tree','hash-object','commit-tree','push'].includes(c.args[0])))
 }
})

test('publisher isolates index, limits the diff to weekly.txt, rechecks head and pushes normally once',async()=>{
 const {git,calls}=repository()
 const {request}=mockApi()
 assert.match(await runWeekly(['--publish'],{key,request,git}),/gh-pages 갱신/)
 const lookup=action=>calls.find(c=>c.args[0]===action)
 const {index}=lookup('read-tree').options
 assert.match(index,/genrank-weekly-/)
 assert.equal(existsSync(index),false)
 assert.equal(lookup('update-index').options.index,index)
 assert.equal(lookup('update-index').args.at(-1),'weekly.txt')
 assert.equal(lookup('commit-tree').args[3],start)
 assert.equal(JSON.parse(lookup('hash-object').options.input).weeks.at(-1).week,upcoming)
 assert.equal(calls.filter(c=>c.args[0]==='ls-remote').length,3)
 assert.deepEqual(calls.filter(c=>c.args[0]==='push').map(c=>c.args),
   [['push','--no-follow-tags','--recurse-submodules=no','origin',end+':refs/heads/gh-pages']])
 assert.doesNotMatch(JSON.stringify(calls),/grk_|PRIVATE/)
})

test('wrong repo, absent feed, extra files and competing release all stop before push',async()=>{
 for(const settings of [{url:'https://wrong.example/'},{missing:true},{extra:true},{moved:true}]){
   const {git,calls}=repository(settings)
   await assert.rejects(runWeekly(['--publish'],{key,git,request:mockApi().request}),/배포/)
   assert.equal(calls.some(c=>c.args[0]==='push'),false)
 }
 await assert.rejects(runWeekly(['--publish'],{key,git:repository({wrongHead:true}).git,request:mockApi().request}),/갱신 결과/)
 for(const args of [['--danger'],['--publish','--check-local']])await assert.rejects(runWeekly(args),/옵션/)
})
