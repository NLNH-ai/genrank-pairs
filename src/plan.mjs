// Only plain titles from the film and board-game decks go into chat text.
const validTitle=title=>typeof title==='string'&&title.length<=80&&/^[가-힣a-zA-Z0-9]+(?: [가-힣a-zA-Z0-9]+)*$/.test(title)

export function decide(cards,frames,first,second){
 if(!Array.isArray(cards)||!Array.isArray(frames)||frames.length!==3||new Set(frames).size!==3)return null
 if(!frames.includes(first)||!frames.includes(second))return null
 const titles=new Set()
 for(const i of frames){
   if(!Number.isSafeInteger(i)||i<0||i>=cards.length)return null
   const card=cards[i]
   if(!validTitle(card?.name)||!Number.isSafeInteger(card.total)||card.total<=0)return null
   titles.add(card.name)
 }
 if(titles.size!==3)return null
 const remaining=frames.filter(i=>i!==first&&i!==second)
 const [a,b]=remaining
 if(remaining.length===1)return {index:a,reason:'only',remaining}
 // Both players struck the same title. Keep reel order for equal counts.
 if(cards[a].total===cards[b].total)return {index:a,reason:'tie',remaining}
 return {index:cards[a].total<cards[b].total?a:b,reason:'rare',remaining}
}

export function invitation(theme,title,when=''){
 if(!['film','play'].includes(theme)||!validTitle(title))return null
 const text=theme==='film'?'우리 둘이 고른 영화 〈'+title+'〉, 같이 볼래?':'우리 둘이 고른 보드게임 〈'+title+'〉, 한 판 할래?'
 if(when==='')return text
 if(typeof when!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)||when.startsWith('0000'))return null
 // Treat the field as a Seoul wall clock. UTC here only checks the calendar
 // and weekday, without applying the device's offset or normalizing bad dates.
 const date=new Date(when+'Z')
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,16)!==when)return null
 const weekday='일월화수목금토'[date.getUTCDay()]
 return text+'\n'+date.getUTCFullYear()+'년 '+(date.getUTCMonth()+1)+'월 '+date.getUTCDate()+'일('+weekday+') '+when.slice(11)+' (한국 시간)'
}
