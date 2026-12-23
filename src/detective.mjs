import {tally} from './deck.mjs'

// The denominator is every answer containing at least one of the three words.
// A response with two or three matching words still contributes only one flag.
function evidence(card,combo,mode){
 const hits=combo.hits.filter(Boolean).length
 const flagged=hits+combo.other
 return {hits,flagged,words:combo.terms.map(t=>t.word),share:hits/flagged,held:tally(card,mode)}
}

export function investigate(cards){
 const cases=[]
 for(const [index,card] of cards.entries()){
   if(!card.total||!card.covered)continue
   const basic=evidence(card,card,'regular')
   const focus=card.focus?evidence(card,card.focus,'focus'):null
   const gain=focus?focus.share-basic.share:0
   cases.push({index,name:card.name,total:card.total,basic,focus,gain})
 }
 const full=cases.filter(c=>c.basic.hits===c.total)
 const noisy=full.filter(c=>c.basic.flagged>2*c.basic.hits)
 const pool=full.length?full:cases
 const lead=[...pool].sort((a,b)=>b.gain-a.gain)[0]
 return {cases,lead,full:full.length,noisy:noisy.length}
}

export function guesses({hits,flagged}){
 const options=new Set([hits,Math.ceil(flagged/4),Math.ceil(3*flagged/4),Math.ceil(flagged/2),flagged,1])
 return [...options].slice(0,3).sort((a,b)=>a-b)
}
