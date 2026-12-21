export const menus=[
 {label:'버거',slug:'restaurant-brands-best-general-3',brands:['버거킹','맥도날드','맘스터치','롯데리아']},
 {label:'치킨',slug:'restaurant-brands-best-general',brands:['BBQ','bhc','교촌치킨','60계치킨']},
 {label:'피자',slug:'restaurant-brands-best-general-2',brands:['도미노피자','파파존스','피자헛','피자스쿨']}
]
const aliases=new Map([['BBQ (제너시스BBQ)','BBQ'],['도미노 (피자 프랜차이즈)','도미노피자']])
export function ranks(entities,brands){
 const positions=brands.map(b=>Math.min(Infinity,...entities.filter(e=>(aliases.get(e.name)||e.name)===b&&Number.isInteger(e.rank)&&e.rank>0).map(e=>e.rank)))
 return positions.map(rank=>rank===Infinity?0:1+positions.filter(x=>x<rank).length)
}
export function compactResponse(raw,menu,week){
 if(raw?.question?.slug!==menu.slug||raw.week_start!==week||!raw.question.text||!Array.isArray(raw.responses))throw Error('질문 또는 주차 불일치')
 const rows=[]
 for(const m of raw.models){
   const r=raw.responses.find(x=>x.model_id===m.model_id)
   if(!m.name||r?.status!=='ok'||r.week_start!==week||!r.entities?.length)continue
   rows.push({id:m.model_id,name:m.name,ranks:ranks(r.entities,menu.brands)})
 }
 if(!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('유효한 응답 부족')
 return {rows,question:raw.question.text,version:raw.methodology_version}
}
export function assemble(weeks){
 const [latest]=weeks
 if(weeks.length!==4||weeks.some(w=>w.parts.length!==3||w.parts.some((p,i)=>p.question!==latest.parts[i].question)))throw Error('서로 다른 질문')
 const complete=latest.parts[0].rows.filter(row=>weeks.every(w=>w.parts.every(part=>part.rows.some(r=>r.id===row.id))))
 if(complete.length<2)throw Error('공통 채널 부족')
 return {models:complete.map(r=>r.name),questions:latest.parts.map(p=>p.question),
  weeks:weeks.map(({week,parts})=>({week,version:parts[0].version,
   matrix:complete.map(m=>parts.map(p=>p.rows.find(r=>r.id===m.id).ranks))}))}
}
export function match(week,order){
 if(!/^[0-3]{3}$/.test(order))throw Error('잘못된 주문')
 const rows=week.matrix.map((matrix,index)=>{
   const points=matrix.map((row,i)=>row[order[i]]?5-row[order[i]]:0)
   return {index,points,total:points.reduce((a,b)=>a+b,0)}
 }).sort((a,b)=>b.total-a.total)
 const leaders=rows.filter(r=>r.total&&r.total===rows[0].total).map(r=>r.index)
 return {rows,leaders,signature:leaders.join(',')}
}
export function swaps(week,order){
 const current=match(week,order)
 const result=[]
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
   if(Number(order[i])===j)continue
   const next=order.slice(0,i)+j+order.slice(i+1)
   const update=match(week,next)
   result.push({next,i,leaders:update.leaders,changed:current.signature!==update.signature,
     flipped:update.leaders.length>0&&current.leaders.length>0&&!update.leaders.some(x=>current.leaders.includes(x))})
 }
 return result
}
export function census({weeks}){
 let changed=0,flipped=0,single=0
 const byMenu=[0,0,0],examples=[]
 for(let n=0;n<64;n++){
   const code=n.toString(4).padStart(3,'0')
   const now=match(weeks[0],code),before=match(weeks[1],code)
   if(now.leaders.length===1)single++
   if(now.signature!==before.signature)changed++
   if(now.leaders.length&&before.leaders.length&&!before.leaders.some(i=>now.leaders.includes(i))){
     flipped++
     if(now.leaders.length===1&&before.leaders.length===1)examples.push(code)
   }
   for(const item of swaps(weeks[0],code))if(item.flipped&&code<item.next)byMenu[item.i]++
 }
 return {changed,flipped,single,byMenu,examples}
}
