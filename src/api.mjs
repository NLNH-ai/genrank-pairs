import {makeBoards} from './game.mjs'
export const categories = {
  food:['외식 브랜드','services-restaurant-brands'],
  film:['한국 영화','content-film-korean'],
  play:['보드게임','products-baby-boardgames']
}
export async function preparePacks(key,cache,request=fetch){
  try{return {packs:await fetchPacks(key,cache,request),status:'ok'}}
  catch(error){
    const status=/지연/.test(error.message)?'slow':/없습니다|적습니다|부족합니다/.test(error.message)?'empty':'failed'
    if(!key?.startsWith('grk_')||/API 오류 40[13]/.test(error.message)||!Object.keys(categories).every(id=>{
      const pack=cache?.[id]
      return pack?.version===3&&pack.slug===categories[id][1]&&pack.week===cache.food.week&&
        /^\d{4}-\d\d-\d\d$/.test(pack.week)&&pack.boards?.length&&pack.boards.every(b=>
          b.names?.length===6&&b.weights?.length===6&&b.weights.every(row=>row.length===6&&
            row.every(x=>Number.isSafeInteger(x)&&x>=0)))
    }))throw error
    return {packs:Object.fromEntries(Object.keys(categories).map(id=>[id,cache[id]])),status}
  }
}
export async function fetchPacks(key, cache={}, request=fetch) {
  if (!key?.startsWith('grk_')) throw Error('GENRANK_API_KEY가 필요합니다. 연습판은 npm run dev로 실행하세요.')
  async function api(path) {
    let response
    try {
      response=await request('https://www.genrank.com/api/v2/'+path,{
        headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000),redirect:'error'
      })
    }catch{throw Error('API 연결 지연 또는 네트워크 오류')}
    if(!response.ok) throw Error('GenRank API 오류 '+response.status)
    try{return await response.json()}catch{throw Error('응답을 읽을 수 없습니다')}
  }
  const {runs}=await api('runs?language=ko')
  const week=runs?.filter(r=>r.status==='completed'&&/^\d{4}-\d\d-\d\d$/.test(r.week_start))
    .map(r=>r.week_start).sort().at(-1)
  if(!week) throw Error('측정 완료된 주가 없습니다')
  const packs={}
  for (const [id,[,slug]] of Object.entries(categories)) {
    if (cache[id]?.week===week && cache[id].slug===slug && cache[id].boards?.length && cache[id].version===3) {
      packs[id]=cache[id]
      continue
    }
    const graph=await api('categories/'+slug+'/graph?language=ko&nodes=24&min_answers=1&domains=1')
    if(graph.category?.key!==slug || !/^\d{4}-\d\d-\d\d$/.test(graph.window?.from_week))
      throw Error('카테고리 또는 시작일 오류')
    packs[id]={version:3,slug,week,from:graph.window.from_week,boards:makeBoards(graph,week)}
  }
  return packs
}
