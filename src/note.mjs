export const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'')
export function inspect(card,line){
 const phrase=clean(line)
 const hits=[card.name,...card.terms.map(t=>t.word)].filter(s=>phrase.includes(clean(s)))
 return {hits,ok:!hits.length&&phrase.length>=6&&new Set(phrase).size>=3&&line.length<=80}
}
export function stamps(days,today){
 const dates=new Set(days.filter(d=>Number.isInteger(d)&&d<=today&&d>today-365))
 let streak=0
 while(dates.has(today-streak))streak++
 return {streak,week:Array.from({length:7},(_,i)=>dates.has(today-6+i)),days:Array.from(dates)}
}
export function variant(card,focus){
 return focus&&card.focus?{...card,...card.focus}:card
}
export function readNote(hash,decks){
 const q=new URLSearchParams(hash.slice(1))
 const theme=q.get('set'),week=q.get('w'),i=q.get('n'),text=q.get('hint')
 if(!['film','play'].includes(theme)||!/^[0-9]{1,2}$/.test(i)||week!==decks[theme].week||!text)return null
 const original=decks[theme].cards[Number(i)]
 const focus=q.get('mode')==='focus'
 if(!original||(focus&&!original.focus))return null
 const card=variant(original,focus)
 if(!inspect(card,text).ok)return null
 return {card,text,theme}
}
