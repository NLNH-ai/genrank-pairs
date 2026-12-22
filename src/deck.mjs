export const themes={
 film:{label:'한국 영화',pool:{
 '기생충':'봉준호 아카데미 황금종려상 작품상 계급 빈부 칸영화제 오스카 빈부격차 반지하',
 '살인의 추억':'봉준호 송강호 형사 사건 화성 살인 실화 범죄 추적 연쇄 범인 미제 수사',
 '올드보이':'박찬욱 최민식 심사위원대상 복수 칸영화제 감금 스릴러 반전 군만두 이우진',
 '극한직업':'코미디 마약반 형사 잠복 치킨 이병헌 수사 천만 닭 류승룡 범죄 관객',
 '명량':'이순신 김한민 최민식 관객 역대 흥행 전투 해전 천만 사극 역사',
 '부산행':'연상호 좀비 열차 공유 재난 기차 글로벌 액션 감염 공포 마동석',
 '파묘':'오컬트 무덤 최민식 김고은 공포 풍수 무당 장재현 미스터리 조상 이장',
 '헤어질 결심':'박찬욱 감독상 박해일 탕웨이 로맨스 형사 멜로 칸영화제 사랑 수사',
 '곡성':'마을 나홍진 오컬트 사건 공포 경찰 외지인 의심 기이 악마 무속 미스터리',
 '국제시장':'관객 흥행 천만 황정민 가족 윤제균 아버지 현대사 전쟁 역사',
 '베테랑':'류승완 재벌 형사 황정민 유아인 범죄 액션 천만 수사 코미디'
 }},
 play:{label:'보드게임',pool:{
 '할리갈리':'과일 순발력 종을 빠르 카드 개수 반응 속도 다섯 땡 합이 관찰력',
 '다빈치 코드':'숫자 타일 상대방 추리 추측 논리 맞히 비밀 단서 심리 예측',
 '스플렌더':'카드 보석 토큰 전략 점수 수집 자원 구매 경제 엔진 귀족',
 '루미큐브':'타일 숫자 조합 순서 수학 색깔 연속 규칙 계산 내려놓',
 '우봉고':'퍼즐 조각 맞추 빠르 공간 도형 시간 모양 채우 배치 테트리스',
 '펭귄 얼음 깨기':'망치 떨어지 조각 두드리 톡톡 긴장 손재주 균형 블록 무너지',
 '딕싯':'카드 그림 상상력 창의력 이야기 표현 감성 연상 설명 동화',
 '우노':'카드 색깔 숫자 색상 순서 공격 규칙 손패 외치 한장',
 '루핑루이':'비행기 닭 조작 순발력 반응 동전 떨어 버튼 타이밍',
 'Blokus':'블록 테트리스 모서리 전략 배치 공간 도형 영역 색깔 퍼즐'
 }}
}
export function clues(name,words,answers){
 const sample=answers.filter(a=>a.names.includes(name))
 const others=answers.filter(a=>!a.names.includes(name))
 const terms=words.split(' ').map(word=>{
   const rows=sample.flatMap((a,i)=>a.body.includes(word)?[i]:[])
   const outside=others.flatMap((a,i)=>a.body.includes(word)?[i]:[])
   return {word,count:rows.length,rows,outside}
 }).filter(t=>t.count>0&&!name.includes(t.word)).sort((a,b)=>b.count-a.count)
 if(terms.length<3||sample.length<3)return null
 const coverage=ts=>new Set(ts.flatMap(t=>t.rows)).size
 const noise=ts=>new Set(ts.flatMap(t=>t.outside)).size
 let best=terms.slice(0,3),focus=best,combinations=0
 const base=coverage(best)
 for(let i=0;i<terms.length;i++)for(let j=i+1;j<terms.length;j++)for(let k=j+1;k<terms.length;k++){
   const tri=[terms[i],terms[j],terms[k]]
   combinations++
   if(coverage(tri)>coverage(best))best=focus=tri
   else if(coverage(tri)===coverage(best)&&noise(tri)<noise(focus))focus=tri
 }
 const stats=tri=>({
   terms:tri.map(({word,count})=>({word,count})),other:noise(tri),
   hits:sample.map((a,i)=>tri.reduce((v,t,j)=>v+(t.rows.includes(i)?2**j:0),0))
 })
 return {name,total:sample.length,base,covered:coverage(best),
   echoes:terms.filter(t=>!best.includes(t)&&!focus.includes(t)&&t.word.length>=2&&t.word.length<=4).map(({word,count})=>({word,count})),
   baseline:terms.slice(0,3).map(t=>t.word),
   ...stats(best),focus:focus===best?null:stats(focus),otherTotal:others.length,combinations,
   sources:[...new Set(sample.map(a=>a.slug))]}
}
function validate(card,words,rows){
 const folds=[]
 for(const slug of card.sources){
   const train=clues(card.name,words,rows.filter(a=>a.slug!==slug))
   if(!train)continue
   const test=rows.filter(a=>a.slug===slug&&a.names.includes(card.name))
   const score=variant=>test.filter(a=>variant.terms.some(t=>a.body.includes(t.word))).length
   folds.push({slug,total:test.length,regular:score(train),focus:score(train.focus||train)})
 }
 return folds
}
export function createDeck(theme,questions){
 const rows=questions.flatMap(q=>q.responses.map(r=>({...r,slug:q.slug})))
 return Object.entries(themes[theme].pool).map(([name,words])=>clues(name,words,rows)).filter(Boolean)
   .map(card=>({...card,folds:validate(card,themes[theme].pool[card.name],rows)}))
   .sort((a,b)=>(b.covered-b.base)-(a.covered-a.base)||b.covered-a.covered)
}
export function tally(card,mode='regular'){
 return card.folds.reduce((sum,f)=>({hit:sum.hit+f[mode],total:sum.total+f.total}),{hit:0,total:0})
}
export function deal(cards,missed=[],random=Math.random){
 const deck=[...cards]
 for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 return deck.sort((a,b)=>Number(missed.includes(b.name))-Number(missed.includes(a.name)))
}
