import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import sharp from 'sharp'
import {questionStats,searchPages,publishSearch} from '../scripts/search.mjs'

const terms=(...words)=>words.map(word=>({word}))
const cards=[
 {name:'명량',terms:terms('관객','역대','흥행'),focus:{terms:terms('해전','전투','이순신')},total:1,covered:1},
 {name:'기생충',terms:terms('감독','수상','작품상'),total:1,covered:1}
]
const questions=questionStats(cards,[
 {slug:'first',text:'수상작 <최고> & "추천"',responses:[
   {names:['기생충'],body:'역대 관객 흥행 수상 수상 비공개'},
   {names:['명량'],body:'해전 관객 흥행'}
 ]},
 {slug:'second',text:'다른 영화?',responses:[{names:['다른 영화'],body:'관객'}]},
 {slug:'empty',text:'빈 질문',responses:[]}
])
const deck={theme:'film',week:'2026-12-20',questions,cards,count:3}
const origin='https://example.org/pairs'

test('counts one hit per response, keeps names and overlap separate without storing raw content',()=>{
 assert.deepEqual(questions[0].items.map(r=>[r.i,r.n,r.hit,r.outside,r.drop]),[[0,1,1,1,1],[1,1,1,0,0]])
 assert.equal(questions[1].items.length,0)
 assert.equal(questions[1].example.drop,1)
 assert.equal(questions[2].example,undefined)
 assert.doesNotMatch(JSON.stringify(questions),/비공개/)
})

test('static pages cross-link real sources, cards and explicit measurement week with clean metadata',()=>{
 const pages=searchPages(deck,origin)
 assert.deepEqual(pages.map(p=>p.name),['category-film','question-first','question-second','question-empty'])
 for(const {name,html,svg} of pages){
   assert.ok(html.includes('rel="canonical" href="'+origin+'/'+name+'.html"'))
   assert.ok(html.includes('property="og:image" content="'+origin+'/'+name+'.png"'))
   assert.ok(html.includes('2026-12-20 시작 주'))
   assert.doesNotMatch(html+svg,/<최고>|undefined|비공개|NaN/)
 }
 assert.match(pages[0].html,/question-first\.html/)
 assert.match(pages[0].html,/href="film-card-0\.html">첫 쪽지 쓰기/)
 assert.match(pages[0].html,/href="film-card-0\.html"><strong>명량/)
 assert.match(pages[0].html,/film-card-1\.html/)
 assert.match(pages[1].html,/genrank\.com\/ko-kr\/q\/first/)
 assert.match(pages[1].html,/film-card-0\.html\?mode=focus#cardSpace/)
 assert.match(pages[1].html,/&lt;최고&gt; &amp; &quot;추천&quot;/)
 assert.match(pages[2].html,/카드 이름이 추출되지/)
 assert.doesNotMatch(pages[3].html,/헷갈리는 단서/)
})

test('publish generates matching social images for the board game category and questions',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pairs-search-'))
 try{
   const paths=await publishSearch({...deck,theme:'play'},origin,dir)
   assert.equal(paths[0],'category-play.html')
   assert.match(await readFile(join(dir,paths[0]),'utf8'),/games\.html/)
   for(const file of paths){
     const {width,height}=await sharp(join(dir,file.replace('.html','.png'))).metadata()
     assert.deepEqual([width,height],[1200,630])
   }
 }finally{await rm(dir,{recursive:true,force:true})}
})
