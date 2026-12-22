// A reply carries one short fragment, never the previous sentence or answer.
const valid=word=>typeof word==='string'&&/^[가-힣]{2,4}$/.test(word)&&new Set(word).size>1
const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'')
function available(card,word){
 if(!valid(word)||!card?.name||!Array.isArray(card.terms))return false
 const terms=[...card.terms,...(card.focus?.terms??[])]
 return [card.name,...terms.map(t=>t.word)].every(value=>{
   const other=compact(value)
   return !other.includes(word)&&!word.includes(other)
 })
}

export function chooseReply(cards,index,text){
 if(!Array.isArray(cards)||!Number.isInteger(index)||!cards[index]||typeof text!=='string'||text.length>80)return null
 const normalized=text.normalize('NFKC')
 // Prefer measured matches. Ties resolve in deck order, then by term frequency.
 let best=null,rate=0
 for(let step=1;step<cards.length;step++){
   const next=(index+step)%cards.length
   const card=cards[next]
   if(card?.name===cards[index].name)continue
   for(const {word,count} of card?.echoes??[]){
     if(normalized.includes(word)&&available(card,word)&&count/card.total>rate){
       rate=count/card.total
       best={index:next,word}
     }
   }
 }
 if(best)return best
 const tokens=normalized.match(/[가-힣]{2,}/g)??[]
 for(const token of tokens){
   // Keep at least two syllables when dropping a common Korean particle.
   const word=token.replace(/^(.{2,}?)(?:에서|에게|으로|처럼|까지|부터|의|을|를|이|가|은|는|에|와|과|도|로)$/,'$1').slice(0,4)
   if(!valid(word))continue
   for(let step=1;step<cards.length;step++){
     const next=(index+step)%cards.length
     if(cards[next]?.name!==cards[index].name&&available(cards[next],word))return {index:next,word}
   }
 }
 return null
}

export function readRelay(params,card){
 const words=params.getAll('ban'),depths=params.getAll('depth')
 if(!words.length&&!depths.length)return {word:'',depth:1}
 if(words.length!==1||depths.length!==1||!/^(?:[2-9]|[1-9]\d)$/.test(depths[0])||!available(card,words[0]))return null
 return {word:words[0],depth:Number(depths[0])}
}

export function relayCard(card,word){
 return available(card,word)?{...card,terms:[...card.terms,{word}]}:card
}
