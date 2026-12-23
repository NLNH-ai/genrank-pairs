import {readFile} from 'node:fs/promises'

// Hold this week's titles fixed. Rows are local to each question-week, so only
// the number of covered answers can be compared, never a bit from another week.
async function measure(week,level,names,key,request){
 let response
 try{
   response=await request('https://www.genrank.com/api/v2/questions/'+level.slug+'/results?language=ko&week='+week,{
     headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000),redirect:'error'
   })
 }catch{throw Error('지난주 상영관 측정 연결 지연 또는 네트워크 오류')}
 if(!response.ok)throw Error('지난주 상영관 API 오류 '+response.status)
 let data
 try{data=await response.json()}catch{throw Error('과거 측정 결과를 읽을 수 없습니다.')}
 if(data?.week_start!==week||data.question?.slug!==level.slug||data.question.text!==level.question||
    !Array.isArray(data.responses))throw Error('같은 질문과 측정 주차가 필요합니다.')
 const rows=data.responses.filter(r=>r?.status==='ok'&&Array.isArray(r.entities)&&r.entities.length)
 if(rows.length!==6||rows.some(r=>!r.model_id||r.week_start!==week)||new Set(rows.map(r=>r.model_id)).size!==6)
   throw Error('같은 주의 서로 다른 응답 채널 6개가 필요합니다.')
 const masks=names.map(name=>rows.reduce((m,row,i)=>
   row.entities.some(e=>e?.name===name)?m|(1<<i):m,0))
 return {week,masks}
}

export async function loadRewind(week,level,key,{read=readFile,request=fetch}={}){
 if(!/^\d{4}-\d\d-\d\d$/.test(week)||!Number.isFinite(Date.parse(week))||new Date(week).toISOString().slice(0,10)!==week)
   throw Error('측정 주차 형식을 확인해 주세요.')
 if(level?.id!=='family'||level.slug!=='film-korean-best-general-6'||!level.question||
    !Array.isArray(level.items)||!level.items.length)throw Error('가족 영화 문제가 필요합니다.')
 const names=level.items.map(c=>c.name)
 if(names.some(n=>typeof n!=='string'||!n.trim())||new Set(names).size!==names.length)
   throw Error('가족 영화 이름이 비었거나 중복됩니다.')
 const weeks=[1,2].map(n=>new Date(Date.parse(week)-n*604800000).toISOString().slice(0,10))
 const saved=await read('examples/rewind.json','utf8').then(JSON.parse).catch(()=>null)
 if(saved?.week===week&&JSON.stringify(saved.names)===JSON.stringify(names)&&
    weeks.every((date,i)=>{
      const row=saved.prior?.[i]
      return row?.week===date&&Array.isArray(row.masks)&&row.masks.length===names.length&&
        row.masks.every(m=>Number.isInteger(m)&&m>=0&&m<=63)
    }))return {week,prior:weeks.map((date,i)=>({week:date,masks:saved.prior[i].masks})),names}
 if(!key)throw Error('지난주 상영관 측정에는 API 키가 필요합니다.')
 const prior=[]
 for(const date of weeks)prior.push(await measure(date,level,names,key,request))
 return {week,prior,names}
}
