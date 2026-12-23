import {nextWeek} from './family.mjs'
import {score} from './matinee.mjs'

function checkItems(items,allowAbsent=false){
 if(!Array.isArray(items)||!items.length)throw Error('투표할 영화 목록이 필요합니다.')
 const names=new Set()
 for(const item of items){
   const name=item?.name
   if(typeof name!=='string'||!name||name.trim()!==name||/[<>\x00-\x1f]/.test(name)||names.has(name))
     throw Error('영화 이름이 잘못되었거나 중복됩니다.')
   const count=allowAbsent&&item.mask===0?0:score([item]).filled
   if(count!==item.count)throw Error('영화 등장 횟수가 좌석과 맞지 않습니다.')
   names.add(name)
 }
}

function tally(items,ballots){
 checkItems(items,true)
 const votes=new Map(items.map(t=>[t.name,0]))
 if(!Array.isArray(ballots)||ballots.length<1||ballots.length>6)throw Error('1명부터 6명까지 투표할 수 있습니다.')
 for(const picks of ballots){
   if(!Array.isArray(picks)||picks.length<1||picks.length>3||new Set(picks).size!==picks.length)
     throw Error('한 사람마다 서로 다른 영화 1~3편을 골라 주세요.')
   for(const name of picks){
     if(!votes.has(name))throw Error('목록에 없는 영화가 있습니다.')
     votes.set(name,votes.get(name)+1)
   }
 }
 return votes
}

// An answer can name something for everyone without a single shared choice.
// Keep the original title order for each week's six local answer bits.
function measure(items,masks,ballots,votes){
 const seats=Array.from({length:6},(_,i)=>{
   const names=items.filter((item,j)=>votes.get(item.name)&&(masks[j]&(1<<i))).map(item=>item.name)
   const shared=names.filter(name=>votes.get(name)===ballots.length)
   const covered=ballots.filter(picks=>picks.some(name=>names.includes(name))).length
   const kind=shared.length?'together':covered===ballots.length?'split':'miss'
   return {kind,names,covered,shared}
 })
 const reachable=seats.filter(s=>s.covered===ballots.length).length
 const together=seats.filter(s=>s.shared.length).length
 return {seats,reachable,together,split:reachable-together}
}

function checkWeeks(items,prior){
 if(!Array.isArray(prior))throw Error('비교할 측정 목록이 필요합니다.')
 const seen=new Set()
 for(const row of prior){
   if(!nextWeek(row?.week)||seen.has(row.week))throw Error('비교할 주차가 잘못되었거나 중복됩니다.')
   const {week,masks}=row
   seen.add(week)
   if(!Array.isArray(masks)||masks.length!==items.length||![...masks].every(m=>Number.isInteger(m)&&m>=0&&m<=63))
     throw Error('지난 주차의 영화별 좌석을 확인해 주세요.')
 }
}

export function consensus(items,ballots,prior=[]){
 const votes=tally(items,ballots),people=ballots.length
 checkWeeks(items,prior)
 const films=items.map(item=>({...item,votes:votes.get(item.name),rank:item.count?1+items.filter(t=>t.count>item.count).length:null}))
   .sort((a,b)=>b.votes-a.votes||a.name.localeCompare(b.name,'ko'))
 const top=films.filter(t=>t.rank===1),joint=films.filter(t=>t.votes===people)
 const history=prior.map(({week,masks})=>{
   const {reachable,together,split}=measure(items,masks,ballots,votes)
   return {week,reachable,together,split}
 })
 const current=measure(items,items.map(t=>t.mask),ballots,votes)
 return {people,films,top,joint,...current,history}
}

// Pick four different titles, then pair the first with each of the other
// three in turn. Swapping voters or reordering a ballot never adds a case.
export function audit(items,prior=[]){
 if(!Array.isArray(items)||items.length<4||items.length>12)throw Error('영화 4~12편이 필요합니다.')
 checkItems(items)
 checkWeeks(items,prior)
 const current=items.map(item=>item.mask)
 const result={pairs:0,hit:0,prior:prior.map(({week})=>({week,hit:0})),without:Array(6).fill(0)}
 function count(a,b,c,d){
   // Disjoint ballots have no joint title. Any common answer must be split.
   const common=masks=>(masks[a]|masks[b])&(masks[c]|masks[d])
   const mask=common(current)
   result.pairs++
   if(mask)result.hit++
   for(let i=0;i<6;i++)if(mask&~(1<<i))result.without[i]++
   for(const [i,row] of prior.entries())if(common(row.masks))result.prior[i].hit++
 }
 const n=items.length
 for(let a=0;a<n-3;a++)for(let b=a+1;b<n-2;b++)
   for(let c=b+1;c<n-1;c++)for(let d=c+1;d<n;d++){
     count(a,b,c,d)
     count(a,c,b,d)
     count(a,d,b,c)
   }
 return result
}
