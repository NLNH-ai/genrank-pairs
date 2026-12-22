// Day numbers come from koreaDay so both decks change at the same midnight.
export function dailyPair(day,sizes={film:11,play:10}){
 if(!Number.isSafeInteger(day))throw new RangeError('날짜를 확인해 주세요.')
 function index(size){
   if(!Number.isSafeInteger(size)||size<1)throw new RangeError('카드 수를 확인해 주세요.')
   const offset=day%size
   return offset<0?size+offset:offset||0
 }
 return {film:index(sizes?.film),play:index(sizes?.play)}
}

export function mission(days,today,mark=''){
 if(!Number.isSafeInteger(today))throw new RangeError('날짜를 확인해 주세요.')
 const log=new Map()
 const stamp=day=>log.get(day)??{day,film:false,play:false}
 for(const entry of Array.isArray(days)?days:[]){
   const {day,film,play}=entry??{}
   if(!Number.isSafeInteger(day)||day<=today-365||day>today)continue
   if(typeof film!=='boolean'||typeof play!=='boolean'||(!film&&!play))continue
   const previous=stamp(day)
   log.set(day,{day,film:previous.film||film,play:previous.play||play})
 }
 if(mark==='film'||mark==='play')log.set(today,{...stamp(today),[mark]:true})
 const week=Array.from({length:7},(_,i)=>stamp(today-6+i))
 const {film,play}=week[6]
 const complete=film&&play
 const count=Number(film)+Number(play)
 // Keep yesterday's streak visible until the player finishes today's pair.
 let streak=0
 for(let day=complete?today:today-1;log.get(day)?.film&&log.get(day).play;day--)streak++
 return {days:[...log.values()].sort((a,b)=>a.day-b.day),week,streak,complete,count}
}
