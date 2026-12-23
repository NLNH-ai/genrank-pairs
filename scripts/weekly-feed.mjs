import {movieRows,tally} from './archive.mjs'
import {validTable} from '../src/family.mjs'
import pack from '../examples/matinee.json' with {type:'json'}

const films=pack.levels.filter(l=>l.id==='family'||l.id==='horror')
const first='2026-12-13'
const object=value=>value&&typeof value==='object'&&!Array.isArray(value)
const validWeek=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&
 Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value

// Never carry raw response bodies, route identifiers or accidental extra fields
// forward from an older public file. Only a title and its count belong here.
function validCounts(counts){
 return validTable(counts)&&Object.keys(counts).every(name=>!/grk_|bearer /i.test(name))
}

function parse(source){
 let data
 try{data=JSON.parse(source)}catch{throw Error('weekly.txt 형식 오류')}
 if(data?.version!==1||!Array.isArray(data.weeks)||!data.weeks.length||
    !data.weeks.every((row,i)=>validWeek(row?.week)&&row.week>=first&&
      (!i||row.week>data.weeks[i-1].week)&&object(row.counts)&&
      Object.keys(row.counts).length&&Object.entries(row.counts).every(([id,counts])=>
        films.some(l=>l.id===id)&&validCounts(counts))))
   throw Error('weekly.txt 측정 목록 오류')
 return data.weeks.map(({week,counts})=>({week,counts}))
}

async function api(path,key,request){
 let response
 try{
   response=await request('https://www.genrank.com/api/v2/'+path,{
     headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000),redirect:'error'
   })
 }catch{throw Error('GenRank API 연결 지연 또는 네트워크 오류')}
 if(!response.ok)throw Error('GenRank API 오류 '+response.status)
 try{return await response.json()}catch{throw Error('GenRank 응답 형식 오류')}
}

export async function weeklyFeed(source,key,request=fetch){
 if(!key?.startsWith('grk_'))throw Error('GENRANK_API_KEY가 필요합니다.')
 const old=parse(source)
 const data=await api('runs?language=ko',key,request)
 const completed=Array.isArray(data?.runs)?data.runs.filter(r=>r?.status==='completed'&&
   validWeek(r.week_start)&&r.week_start>=first).map(r=>r.week_start):[]
 if(!completed.length||completed.sort().at(-1)<old.at(-1).week)throw Error('최신 완료 주차를 확인할 수 없습니다.')

 const dates=[...new Set([...old.map(r=>r.week),...completed])].sort().slice(-12)
 const records=new Map(old.map(r=>[r.week,r])),missing=[]
 let changed=false
 for(const week of dates){
   const counts=old.find(r=>r.week===week)?.counts??{}
   for(const film of films){
     if(counts[film.id]||!completed.includes(week))continue
     const path='questions/'+film.slug+'/results?language=ko&week='+week
     const rows=movieRows(await api(path,key,request),week,film)
     const titles=tally(rows)
     // Six verified answers are necessary for a comparable denominator.
     // Keep the other film and retry this question on the next run.
     if(!validCounts(titles)){missing.push(week+' '+film.id);continue}
     counts[film.id]=titles
     changed=true
   }
   if(Object.keys(counts).length)records.set(week,{week,counts})
 }
 const weeks=[...records.values()].sort((a,b)=>a.week.localeCompare(b.week)).slice(-12)
 return {feed:{version:1,weeks},changed,missing}
}
