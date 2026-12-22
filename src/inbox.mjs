import {inspect} from './note.mjs'
import {chooseReply} from './relay.mjs'

// Original starter notes. Revalidate both the clue and its handoff on each build.
const starters=[
 ['살인의 추억','비 오는 밤의 사건을 쫓던 남자가 마지막엔 우리를 바라봐요'],
 ['기생충','반지하 식구들이 언덕 위 저택에 모두 취직한 뒤 벌어지는 사건'],
 ['올드보이','최민식이 십오 년 동안 먹은 군만두의 맛을 찾아다녀요'],
 ['명량','최민식이 이끄는 열두 척의 배가 거센 물살을 가르며 버텨요'],
 ['국제시장','역사의 소용돌이 속에서 부산 꽃분이네를 지키며 아버지를 기다려요'],
 ['곡성','딸을 구하려는 아빠가 마주한 미스터리, 대문 앞에서 닭이 울어요'],
 ['베테랑','재벌 삼세를 끝까지 쫓는 경찰과 명동 한복판의 한판 승부'],
 ['부산행','아빠와 딸이 감염된 사람들을 피해 기차 칸을 건너는 생존 액션'],
 ['파묘','수상한 무덤을 옮기는 날, 땅속에 두 겹으로 묻힌 미스터리가 깨어나요'],
 ['극한직업','경찰이 잠복하려고 연 치킨집에 손님이 너무 많이 몰려와요']
]

export function inboxList(cards){
 if(cards.length<3)return []
 const list=[]
 for(const [name,text] of starters){
   const index=cards.findIndex(c=>c.name===name)
   if(index<0||!inspect(cards[index],text).ok)continue
   const next=chooseReply(cards,index,text)
   if(!next||!cards[next.index].echoes.some(t=>t.word===next.word))continue
   list.push({index,text})
 }
 return list
}

export function todaysNote(deck,day){
 const {cards,week,inbox}=deck
 if(!inbox?.length||!Number.isSafeInteger(day)||day<0)return null
 const {index,text}=inbox[day%inbox.length]
 const card=cards[index]
 const choices=[1,2].map(i=>cards[(index+i)%cards.length].name)
 choices.splice(day%3,0,card.name)
 return {card,text,theme:'film',index,relay:{word:'',depth:1},week,choices,day}
}
