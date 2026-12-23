import {readFile} from 'node:fs/promises'
import {categories} from '../src/api.mjs'
import {lineup,score} from '../src/matinee.mjs'

const rounds=[['family','film-korean-best-general-6',3],['horror','film-korean-best-general-4',2]]
const titleOk=name=>typeof name==='string'&&name.length>0&&name.length<=150&&name===name.trim()&&
 !/[<>\x00-\x1f]|grk_|bearer /i.test(name)

async function cached(read,file){
 try{return JSON.parse(await read(file,'utf8'))}catch{return null}
}

function complete(rows){
 return Array.isArray(rows)&&rows.length===6&&rows.every(r=>Array.isArray(r)&&r.length&&r.every(titleOk))
}

export function movieRows(data,week,{slug,question}={}){
 if(!week||!slug||!titleOk(question)||data?.week_start!==week||data.question?.slug!==slug||
   data.question.text!==question||!Array.isArray(data.responses))return null
 const rows=data.responses.filter(r=>r?.status==='ok'&&Array.isArray(r.entities)&&r.entities.length)
 if(rows.length!==6||rows.some(r=>r.week_start!==week||!r.model_id)||new Set(rows.map(r=>r.model_id)).size!==6)return null
 const names=rows.map(r=>r.entities.map(e=>e?.name))
 return complete(names)?names:null
}

async function measure(week,level,local,key,request){
 const {slug,question}=level
 const saved=Array.isArray(local)&&local.find(q=>q?.week===week&&q.slug===slug)
 if(saved?.text===question&&Array.isArray(saved.responses))return saved.responses.map(r=>r?.names)
 if(!key)return null
 try{
   const response=await request('https://www.genrank.com/api/v2/questions/'+slug+'/results?language=ko&week='+week,{
     headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(12000)
   })
   if(!response.ok)return null
   return movieRows(await response.json(),week,level)
 }catch{return null} // A missing comparison must not block the live puzzle.
}

export function tally(rows){
 if(!complete(rows))return null
 const counts=new Map()
 for(const row of rows){
   for(const name of new Set(row))counts.set(name,(counts.get(name)??0)+1)
 }
 // Sort the dictionary to keep even first-occurrence order out of the archive.
 return Object.fromEntries([...counts].sort(([a],[b])=>a<b?-1:a>b?1:0))
}

function agrees(counts,level){
 if(!counts||typeof counts!=='object'||Array.isArray(counts))return false
 const entries=Object.entries(counts)
 if(!entries.length||entries.some(([name,n])=>!titleOk(name)||!Number.isInteger(n)||n<1||n>6))return false
 if(!level)return true
 return entries.length===level.expanded?.names&&Array.isArray(level.items)&&
   entries.filter(([,n])=>n>=2).length===level.items.length&&
   level.items.every(c=>titleOk(c?.name)&&counts[c.name]===c.count&&Number.isInteger(c.mask)&&
     c.mask>0&&c.mask<=63&&score([c]).filled===c.count)
}

// The paired release also supplies the question text for a non-playable week
// (e.g. a single film covered all six responses). Its counts are still useful.
function restore(saved,reference,week,previous,level){
 const {id,slug,question,limit}=level
 if(saved?.week!==week||saved.previous?.week!==previous.week||reference?.week!==week||
   !Array.isArray(reference.levels)||!Array.isArray(saved.previous.levels))return null
 const same=l=>l?.id===id&&l.slug===slug&&l.question===question&&l.limit===limit
 const source=reference.levels.find(same)
 const prior=saved.previous.levels.find(l=>l?.id===id)
 if(!source||JSON.stringify(source.items)!==JSON.stringify(level.items)||prior&&!same(prior)||
   !agrees(saved.counts?.[id],level)||!agrees(saved.previousCounts?.[id],prior))return null
 return {now:saved.counts[id],before:saved.previousCounts[id],prior}
}

export async function loadArchive(week,levels,key,{read=readFile,request=fetch}={}){
 if(!/^\d{4}-\d\d-\d\d$/.test(week)||!Number.isFinite(Date.parse(week))||new Date(week).toISOString().slice(0,10)!==week)
   throw Error('측정 주차 형식을 확인해 주세요.')
 if(!Array.isArray(levels))throw Error('비교할 상영관 목록이 필요합니다.')
 const previous={week:new Date(Date.parse(week)-604800000).toISOString().slice(0,10),levels:[]}
 const counts={},previousCounts={}
 const saved=await cached(read,'examples/archive.json')
 const reference=saved?.week===week&&await cached(read,'examples/matinee.json')
 const local=await cached(read,'.cache/word-'+categories.film[1]+'.json')
 for(const [id,slug,limit] of rounds){
   const level=levels.find(l=>l?.id===id&&l.theme==='film'&&l.slug===slug&&l.limit===limit)
   if(!level||!titleOk(level.question)||!titleOk(level.title))continue
   const release=restore(saved,reference,week,previous,level)
   if(release){
     counts[id]=release.now
     previousCounts[id]=release.before
     if(release.prior)previous.levels.push(release.prior)
     continue
   }
   const current=await measure(week,level,local,key,request)
   const now=tally(current)
   // Absence from a complete table means zero. An omitted table is unknown.
   if(agrees(now,level))counts[id]=now
   const rows=await measure(previous.week,level,local,key,request)
   const prior=tally(rows)
   if(!prior)continue
   previousCounts[id]=prior
   const puzzle=lineup(rows,limit)
   if(puzzle)previous.levels.push({id,theme:'film',slug,title:level.title,question:level.question,limit,...puzzle})
 }
 return {week,previous,counts,previousCounts}
}
