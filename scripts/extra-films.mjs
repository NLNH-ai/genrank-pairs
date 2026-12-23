import {readFile} from 'node:fs/promises'
import {movieRows} from './archive.mjs'
import {nextWeek} from '../src/family.mjs'
import {score} from '../src/matinee.mjs'

const count=mask=>mask===0?0:score([{mask}]).filled
const validMask=mask=>Number.isInteger(mask)&&mask>=0&&mask<=63

async function measure(weeks,level,key,request){
 const films=new Map()
 for(const [index,week] of weeks.entries()){
   let response
   try{
     response=await request('https://www.genrank.com/api/v2/questions/'+level.slug+'/results?language=ko&week='+week,{
       headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000),redirect:'error'
     })
   }catch{throw Error('추가 영화 측정 연결 지연 또는 네트워크 오류')}
   if(!response.ok)throw Error('추가 영화 API 오류 '+response.status)
   let data
   try{data=await response.json()}catch{throw Error('영화 측정 자료를 읽을 수 없습니다.')}
   const rows=movieRows(data,week,level)
   if(!rows)throw Error('추가 영화도 같은 주의 정상 답변 6개가 필요합니다.')
   for(const [i,names] of rows.entries())for(const name of names){
     if(!films.has(name))films.set(name,[0,0,0])
     films.get(name)[index]|=1<<i
   }
 }
 return Object.fromEntries([...films].sort(([a],[b])=>a.localeCompare(b,'ko')))
}

// A mask is meaningful only in the answer order used by the eight original
// titles for that week. Never mix two releases or assume a missing week is zero.
function extras(films,level,rewind){
 if(!films||typeof films!=='object'||Array.isArray(films))throw Error('추가 영화 표가 필요합니다.')
 const entries=Object.entries(films)
 if(entries.some(([name,masks])=>!name||name.length>150||name.trim()!==name||/[<>\x00-\x1f]|grk_|bearer /i.test(name)||
   !Array.isArray(masks)||masks.length!==3||![...masks].every(validMask)||!masks.some(Boolean)))
   throw Error('추가 영화 제목과 답변 위치를 확인해 주세요.')
 if(entries.filter(([,m])=>m[0]).length!==level.expanded.names||
    !level.items.every(({name,mask,count:n},i)=>Object.hasOwn(films,name)&&films[name][0]===mask&&count(mask)===n&&
      rewind.prior.every((row,j)=>films[name][j+1]===row.masks[i])))
   throw Error('기존 투표판과 추가 영화의 답변 위치가 다릅니다.')
 const extra=entries.filter(([name])=>!rewind.names.includes(name))
 if(extra.some(([,m])=>count(m[0])>1))throw Error('기본 후보에서 누락된 영화가 있습니다.')
 return extra.map(([name,[mask,...prior]])=>({name,mask,count:count(mask),prior}))
}

export async function loadExtraFilms(week,level,rewind,key,{read=readFile,request=fetch,snapshot}={}){
 if(!nextWeek(week)||level?.id!=='family'||level.slug!=='film-korean-best-general-6'||
    !level.expanded?.names||!level.items?.length||rewind?.week!==week||
    JSON.stringify(rewind.names)!==JSON.stringify(level.items.map(t=>t.name))||
    rewind.prior?.length!==2||nextWeek(rewind.prior[0]?.week)!==week||
    nextWeek(rewind.prior[1]?.week)!==rewind.prior[0].week)
   throw Error('같은 가족 영화 질문과 연속 3주 측정 자료가 필요합니다.')
 const weeks=[week,...rewind.prior.map(t=>t.week)]
 const cached=await read('examples/extra-films.json','utf8').then(JSON.parse).catch(()=>null)
 if(JSON.stringify(cached?.weeks)===JSON.stringify(weeks))return extras(cached.films,level,rewind)
 if(!key)throw Error('추가 영화 측정에는 API 키가 필요합니다.')
 const films=await measure(weeks,level,key,request)
 const result=extras(films,level,rewind)
 if(snapshot)await snapshot({weeks,films})
 return result
}
