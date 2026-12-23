import {inspect} from './note.mjs'
import {chooseReply,relayCard} from './relay.mjs'

// Links carry two earlier card positions, never the earlier sentences.
export function previousFrames(params,cards,index,depth){
 const raw=params.getAll('frames')
 if(raw.length!==1||!/^\d{1,2}(?:,\d{1,2})?$/.test(raw[0]))return []
 const arr=raw[0].split(',').map(Number)
 if(arr.length>=depth||arr.some((n,i)=>!cards[n]||n===(arr[i+1]??index)))return []
 return arr
}

// Two edits of a single hint. The route is always derived from this week's data.
const drafts={
 '헤어질 결심':['안개 속에서 여자를 뒤쫓는 ','형사','경찰'],
 '극한직업':['닭을 튀기며 기다리는 건 손님이 아닌 ','범인'],
 '살인의 추억':['비 오는 날 논두렁에서 시작된 ','사건','추적'],
 '기생충':['비가 쏟아지던 날 반지하 식구들에게 닥친 ','사건','반전'],
 '올드보이':['십오 년 동안 군만두만 먹은 남자의 ','복수','추적'],
 '베테랑':['재벌 삼세를 뒤쫓는 ','경찰','수사'],
 '부산행':['딸과 함께 달리는 객실에서 살아남아야 하는 ','스릴러','미스터리'],
 '명량':['열두 척의 배를 이끄는 장군의 ','전쟁','승리'],
 '파묘':['돈을 받고 무덤을 옮기다 만난 ','사건','반전'],
 '곡성':['딸을 지키려는 아빠가 시작한 ','수사','추적'],
 '국제시장':['부산 꽃분이네에서 아버지를 기다리는 한 남자의 ','역사','사랑']
}

export function samples(card,cards,index){
 const [start,...ends]=drafts[card.name]??[]
 return ends.flatMap(word=>{
   const text=start+word
   const next=chooseReply(cards,index,text)
   if(!inspect(card,text).ok||next?.word!==word||!cards[next.index].echoes.some(e=>e.word===word))return []
   return [{word,text}]
 })
}

// Resolve two measured example links again on the receiving phone, without
// crediting a solved ticket or forwarding a custom sentence.
export function previewRoute(cards,index,word){
 if(!Array.isArray(cards)||!Number.isInteger(index)||!cards[index]||typeof word!=='string')return null
 const first=samples(cards[index],cards,index).find(s=>s.word===word)
 if(!first)return null
 const next=chooseReply(cards,index,first.text)
 const middle=relayCard(cards[next.index],next.word)
 for(const sample of samples(middle,cards,next.index)){
   const last=chooseReply(cards,next.index,sample.text)
   if(last.index!==index)return {frames:[index,next.index,last.index],words:[word,last.word]}
 }
 return null
}
