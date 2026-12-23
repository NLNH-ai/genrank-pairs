import {readFile,writeFile} from 'node:fs/promises'
import {categories} from '../src/api.mjs'
import {lineup} from '../src/matinee.mjs'

// Curated from the 16 question deck. Rules and slugs stay fixed when the
// measurement week changes. No titles, answers or winning sets are hardcoded.
const rounds=[
 ['family','film','film-korean-best-general-6','가족 영화',3],
 ['horror','film','film-korean-best-general-4','공포 영화',2],
 ['board','play','board-games-families-kids-ko','가족 보드게임',3],
 ['school','play','baby-boardgames-best-general','초등 보드게임',2],
 ['five','play','baby-boardgames-best-toddler-boardgames-2','다섯 살 보드게임',3],
 ['brain','play','baby-boardgames-best-educational-games','두뇌 보드게임',2]
]

async function cached(read,path){
 try{return JSON.parse(await read(path,'utf8'))}catch{return null}
}

async function measure(week,slug,key,request){
 if(!key)throw Error('상영관의 새 측정에는 API 키가 필요합니다.')
 let response
 try{
   response=await request('https://www.genrank.com/api/v2/questions/'+slug+'/results?language=ko&week='+week,{
     headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(12000)
   })
 }catch{throw Error('상영관 측정 연결 지연 또는 네트워크 오류')}
 if(!response.ok)throw Error('상영관 질문 API 오류 '+response.status)
 let data
 try{data=await response.json()}catch{throw Error('상영관 응답을 읽을 수 없습니다.')}
 if(data?.question?.slug!==slug||data.week_start!==week||!Array.isArray(data.responses))
   throw Error('상영관 질문 또는 측정 주차가 다릅니다.')
 const rows=data.responses.filter(r=>r?.status==='ok'&&Array.isArray(r.entities)&&r.entities.length)
 if(rows.some(r=>(r.week_start&&r.week_start!==week)||!r.model_id)||new Set(rows.map(r=>r.model_id)).size!==rows.length)
   throw Error('상영관 응답의 주차 또는 채널을 확인해 주세요.')
 return {text:data.question.text,responses:rows.map(r=>({names:r.entities.map(e=>e?.name)}))}
}

export async function loadMatinee(week,key,{read=readFile,write=writeFile,request=fetch}={}){
 if(!/^\d{4}-\d\d-\d\d$/.test(week)||!Number.isFinite(Date.parse(week))||new Date(week).toISOString().slice(0,10)!==week)
   throw Error('측정 주차 형식을 확인해 주세요.')
 const path='.cache/matinee-v1-'+week+'.json'
 for(const file of ['examples/matinee.json',path]){
   const pack=await cached(read,file)
   if(pack?.week===week&&Array.isArray(pack.levels)&&pack.levels.length&&pack.levels.every(l=>
     rounds.some(([id,theme,slug,,limit])=>l?.id===id&&l.theme===theme&&l.slug===slug&&l.limit===limit)&&
     l.full>0&&l.expanded?.full>=l.full&&Array.isArray(l.items)&&l.items.length>l.limit&&
     l.items.every(c=>c?.name&&Number.isInteger(c.mask)&&c.mask>0&&c.mask<64)))return pack
 }
 const local={}
 for(const theme of ['film','play'])local[theme]=await cached(read,'.cache/word-'+categories[theme][1]+'.json')
 const levels=[]
 for(const [id,theme,slug,title,limit] of rounds){
   const entries=local[theme]
   const saved=Array.isArray(entries)&&entries.find(q=>q?.week===week&&q.slug===slug&&Array.isArray(q.responses))
   const q=saved||await measure(week,slug,key,request)
   if(typeof q.text!=='string'||!q.text.trim())throw Error('상영관 질문이 비어 있습니다.')
   const puzzle=lineup(q.responses.map(r=>r?.names),limit)
   if(puzzle)levels.push({id,theme,slug,title,question:q.text,limit,...puzzle})
 }
 if(!levels.length)throw Error('이번 주에는 완성 가능한 상영관 문제가 없습니다.')
 const pack={week,levels}
 await write(path,JSON.stringify(pack))
 return pack
}
