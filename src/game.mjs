// Six labels have just 5 × 3 × 1 possible perfect matchings.
function pairings([a,...rest]) {
  if (a === undefined) return [[]]
  return rest.flatMap(b => pairings(rest.filter(n=>n!==b)).map(tail=>[[a,b],...tail]))
}
const options = pairings([0,1,2,3,4,5])
export function score(board, pairs) {
  const used = pairs.flat()
  if (pairs.some(p=>p.length!==2) || new Set(used).size!==used.length ||
      used.some(i=>!Number.isInteger(i)||i<0||i>=6)) throw Error('중복되거나 잘못된 짝')
  return pairs.reduce((total,[a,b])=>total+board.weights[a][b],0)
}
export function solve(board, pairs=[]) {
  const sorted = options.map(p=>({pairs:p,total:score(board,p)})).sort((a,b)=>b.total-a.total)
  const mine = score(board,pairs)
  const best = sorted[0].total
  const rank = 1+sorted.filter(p=>p.total>mine).length
  return {best, mine, rank, optimal:sorted[0].pairs, ties:sorted.filter(p=>p.total===best).length}
}
// Only exchanges across two pairs are legal. Keep the third pair in place.
export function bestExchange(board,pairs) {
  const base=score(board,pairs)
  if(pairs.length!==3) throw Error('세 쌍을 골라야 합니다')
  let choice=null
  for(let i=0;i<2;i++){
    for(let j=i+1;j<3;j++){
      for(const b of pairs[j]){
        const a=pairs[i][1]
        const next=pairs.map(pair=>pair.map(v=>v===a?b:v===b?a:v))
        const gain=score(board,next)-base
        if(gain>(choice?.gain??0))choice={a,b,next,gain}
      }
    }
  }
  return choice
}
// Three possible ways to complete the board after locking a particular pair.
export function lockPair(board,pair){
  if(!pair){
    const flat=board.weights.flat()
    const i=flat.indexOf(Math.max(...flat))
    pair=[Math.floor(i/6),i%6]
  }
  const value=score(board,[pair])
  const free=[0,1,2,3,4,5].filter(i=>!pair.includes(i))
  const choices=pairings(free).map(rest=>[pair,...rest])
  const best=choices.sort((a,b)=>score(board,b)-score(board,a))[0]
  return {pair,value,pairs:best,ceiling:score(board,best)}
}
export function pick(state,i) {
  const {pairs,first}=state
  if (pairs.some(p=>p.includes(i))) return {first:null,pairs:pairs.filter(p=>!p.includes(i))}
  if (first===null || first===i) return {pairs,first:first===null?i:null}
  return {first:null,pairs:[...pairs,[first,i]]}
}
export function makeBoards(graph,week,limit=5) {
  const {nodes,edges}=graph
  if (!Array.isArray(nodes)||!Array.isArray(edges)||graph.window?.to_week!==week)
    throw Error('측정 주 또는 응답 형식 오류')
  const ids = new Map(nodes.map((node,i)=>[node.id,i]))
  if(ids.size!==nodes.length)throw Error('중복된 이름 ID')
  const weights=nodes.map(()=>nodes.map(()=>0))
  const evidence=nodes.map(()=>nodes.map(()=>null))
  for(const {a,b,answers,questions,surfaces} of edges) {
    if (!ids.has(a)||!ids.has(b)||a===b||!Number.isSafeInteger(answers)||answers<1) throw Error('잘못된 공동 언급 수치')
    if(weights[ids.get(a)][ids.get(b)])throw Error('중복된 공동 언급')
    weights[ids.get(a)][ids.get(b)]=weights[ids.get(b)][ids.get(a)]=answers
    if([questions,surfaces].every(n=>Number.isSafeInteger(n)&&n>0&&n<=answers)){
      evidence[ids.get(a)][ids.get(b)]=evidence[ids.get(b)][ids.get(a)]={questions,surfaces}
    }
  }
  const pool=nodes.map((_,i)=>i).filter(i=>typeof nodes[i].name==='string'&&
    nodes[i].name.trim()&&nodes[i].name.length<=22&&weights[i].some(Boolean))
  if(pool.length<6) throw Error('짝을 만들 수 있는 이름이 6개보다 적습니다')
  let seed=Number(week.replaceAll('-',''))||1917
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const seen=new Set(), boards=[]
  for(let attempt=0;attempt<240 && boards.length<(week==='practice'?limit:120);attempt++){
    const bag=pool.slice()
    const chosen=[]
    // Pick three disjoint, observed edges before shuffling. No stranded card.
    while(chosen.length<6 && bag.length){
      const a=bag.splice(Math.floor(random()*bag.length),1)[0]
      const neighbors=bag.filter(b=>weights[a][b]>0)
      if(!neighbors.length) continue
      const b=neighbors[Math.floor(random()*neighbors.length)]
      bag.splice(bag.indexOf(b),1)
      chosen.push(a,b)
    }
    if(chosen.length!==6)continue
    const key=chosen.slice().sort((a,b)=>a-b).join(',')
    if(seen.has(key))continue
    seen.add(key)
    const order=[]
    while(chosen.length) order.push(chosen.splice(Math.floor(random()*chosen.length),1)[0])
    const board={names:order.map(i=>nodes[i].name),weights:order.map(i=>order.map(j=>weights[i][j]))}
    if(new Set(board.names).size!==6 || solve(board).ties>=5)continue
    if(week!=='practice'){
      board.evidence=order.map(i=>order.map(j=>evidence[i][j]))
      board.entities=order.map(i=>({slug:nodes[i].slug,answers:nodes[i].answers}))
    }
    boards.push(board)
  }
  if (!boards.length) throw Error('점수를 구분할 만한 조합이 부족합니다')
  if(week==='practice')return boards
  // Open with a legible puzzle. Later rounds reward breaking a tempting pair.
  const [intro,...remaining]=boards
  const chosen=[intro]
  const candidates=remaining.map(board=>{
    const totals=options.map(p=>score(board,p))
    const strongest=Math.max(...board.weights.flat())
    const {optimal,ties}=solve(board)
    const trap=optimal.every(([a,b])=>board.weights[a][b]<strongest)&&ties===1
    const variety=new Set(totals).size
    const density=board.weights.flat().filter(n=>n>0).length/2
    return {board,value:variety+density-(ties-1)*5+(trap?8:0)}
  })
  while(chosen.length<limit&&candidates.length){
    const merit=({board,value})=>{
      const overlap=Math.max(...chosen.map(prev=>prev.names.filter(n=>board.names.includes(n)).length))
      return value-overlap*3
    }
    const best=candidates.reduce((a,b)=>merit(a)>=merit(b)?a:b)
    chosen.push(best.board)
    candidates.splice(candidates.indexOf(best),1)
  }
  return chosen
}
