// Compare both conditional shares with the same numerator, never a popularity rank.
export function letter(board,[a,b]){
 const both=board.weights[a][b]
 const totals=[a,b].map(i=>board.entities?.[i]?.answers)
 if(!both||totals.some(n=>!Number.isSafeInteger(n)||n<both))return null
 return {both,pair:[a,b],totals,percent:totals.map(n=>Math.round(100*both/n)),info:board.evidence?.[a]?.[b]}
}
export function dailyLetter(board,day,skip=[]){
 const options=[]
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
   if(skip.includes(i)&&skip.includes(j))continue
   const item=letter(board,[i,j])
   if(item&&item.both>=3&&item.percent[0]!==item.percent[1])options.push(item)
 }
 if(!options.length)return null
 return options[day%options.length]
}
export function recordVote(previous,day,choice,correct){
 if(previous?.day===day)return previous
 const streak=previous?.day===day-1?previous.streak+1:1
 return {day,choice,correct,streak,played:(previous?.played||0)+1,wins:(previous?.wins||0)+Number(correct)}
}
export function koreaDay(now){
 return Math.floor((now+9*3600000)/86400000)
}
