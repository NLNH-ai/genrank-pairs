import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ranks,compactResponse,assemble,match,swaps,census} from '../src/lunch.mjs'
const menu={slug:'q',brands:['BBQ','A','B','C']}
const entities=[{name:'A',rank:6},{name:'BBQ (제너시스BBQ)',rank:1},{name:'B',rank:6}]
const raw={question:{slug:'q',text:'치킨'},week_start:'w',models:[1,2,3].map(i=>({model_id:i,name:'m'+i})),responses:[1,2,3].map(i=>({model_id:i,week_start:'w',status:i===3?'failed':'ok',entities}))}
test('skip missing responses, normalize aliases, retain ties and missing brands',()=>{
 assert.deepEqual(ranks(entities,menu.brands),[1,2,2,0])
 const part=compactResponse(raw,menu,'w')
 assert.equal(part.rows.length,2)
 assert.throws(()=>compactResponse(raw,menu,'x'))
 assert.throws(()=>compactResponse({...raw,responses:[]},menu,'w'))
 const weeks=Array(4).fill({week:'w',parts:[part,part,part]})
 assert.equal(assemble(weeks).models.length,2)
 assert.throws(()=>assemble([]))
 assert.throws(()=>assemble(Array(4).fill({parts:[part,part,{...part,rows:[]}]})))
})
test('all ties and absent orders have no fabricated sole winner',()=>{
 const matrix=[Array(3).fill([1,2,3,0]),Array(3).fill([2,1,3,0])]
 const week={matrix}
 assert.deepEqual(match(week,'333').leaders,[])
 assert.deepEqual(match(week,'012').leaders,[0,1])
 assert.throws(()=>match(week,'401'))
 assert.equal(swaps(week,'000').length,9)
 const counts=census({weeks:[week,{matrix:matrix.slice().reverse()}]})
 assert.equal(counts.flipped,counts.single)
 assert.equal(counts.examples.length,counts.single)
 assert.ok(counts.changed>0)
 assert.ok(counts.byMenu.every(n=>n>0&&n<=96))
})
