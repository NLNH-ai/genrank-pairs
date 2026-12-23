// One bit per answer within a single question. Neither the bit position nor
// the title frequency is an audience rating or a persistent model identifier.
export function score(items){
 let mask=0,mentions=0
 for(const item of items){
   if(!Number.isInteger(item?.mask)||item.mask<1||item.mask>63)throw Error('여섯 좌석을 벗어난 카드입니다.')
   mask|=item.mask
   mentions+=bits(item.mask)
 }
 const filled=bits(mask)
 const overlap=mentions-filled
 return {mask,filled,overlap,perfect:filled===6&&overlap===0}
}

function bits(mask){
 let count=0
 while(mask){mask&=mask-1;count++}
 return count
}

// Each week is a separate six-answer sample. Never OR masks across weeks.
export function compare(weeks,ids){
 const rounds=weeks.map(({masks})=>score(ids.map(i=>({mask:masks[i]})).filter(t=>t.mask!==0)))
 return {rounds,total:rounds.reduce((sum,r)=>sum+r.filled,0)}
}

export function challenge(weeks){
 let best=0,winners=0
 const n=weeks[0].masks.length
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++){
   const {total}=compare(weeks,[a,b,c])
   if(total>best){best=total;winners=0}
   if(total===best)winners++
 }
 return {best,winners}
}

// Count every unordered line-up of the stated size, including line-ups with
// equal masks but different titles. Never materialize or ship the solution list.
function audit(items,limit,track=[]){
 const chosen=[]
 let combos=0,full=0,perfect=0,withRequired=0,required=[]
 function visit(start){
   if(chosen.length<limit){
     for(let i=start;i<=items.length-(limit-chosen.length);i++){
       chosen.push(items[i])
       visit(i+1)
       chosen.pop()
     }
     return
   }
   combos++
   const match=score(chosen)
   if(match.filled!==6)return
   const names=chosen.map(c=>c.name)
   required=full?required.filter(n=>names.includes(n)):names
   full++
   if(match.perfect)perfect++
   if(track.every(n=>names.includes(n)))withRequired++
 }
 visit(0)
 return {combos,full,perfect,required,withRequired}
}

// The minimum of two appearances is a game rule. Count the unrestricted
// space separately to check which discoveries survive adding singletons.
export function lineup(rows,limit){
 if(![2,3].includes(limit)||!Array.isArray(rows)||rows.length!==6)return null
 const masks=new Map()
 for(const [i,row] of rows.entries()){
   if(!Array.isArray(row)||!row.length)return null
   for(const name of row){
     if(typeof name!=='string'||!name.trim()||/[<>\x00-\x1f]/.test(name))return null
     masks.set(name,(masks.get(name)??0)|(1<<i))
   }
 }
 const all=Array.from(masks,([name,mask])=>({name,mask,count:bits(mask)}))
 const items=all.filter(c=>c.count>=2).sort((a,b)=>b.count-a.count)
 // Do not silently drop titles, truncate a page, or publish a trivial round.
 if(items.length<=limit||items.length>12||all.length>120||items[0].count===6)return null
 const {combos,full,perfect,required}=audit(items,limit)
 if(!full||full===combos)return null
 const expanded={names:all.length,...audit(all,limit,required)}
 return {items,combos,full,perfect,required,expanded}
}
