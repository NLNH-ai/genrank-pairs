import {makeBoards} from '../src/game.mjs'
const labels={
 food:'맘스터치|버거킹|김밥천국|본죽|샐러디|서브웨이|한솥|롯데리아|떡볶이|피자스쿨|교촌치킨|굽네치킨',
 film:'기생충|괴물|살인의 추억|부산행|명량|극한직업|국제시장|광해|암살|베테랑|도둑들|신세계',
 play:'할리갈리|스플렌더|루미큐브|다빈치 코드|우노|젠가|딕싯|체스|바둑|장기|블로커스|부루마불'
}
export function fixture(id){
  const nodes=labels[id].split('|').map((name,id)=>({id,name}))
  const edges=nodes.flatMap(({id:a})=>nodes.slice(a+1).map(({id:b})=>({
    a,b,answers:1+(a*17+b*23+a*b*9)%26+(Math.floor(a/2)===Math.floor(b/2)?16:0)
  })))
  return {nodes,edges,window:{to_week:'practice'}}
}
export function examples(){
  return Object.fromEntries(Object.keys(labels).map(id=>[id,{week:'practice',boards:makeBoards(fixture(id),'practice')}]))
}
