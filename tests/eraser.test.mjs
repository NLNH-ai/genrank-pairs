import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mysteries,record} from '../src/eraser.mjs'
test('exclude echoes and scarce groups, count answers rather than repetitions',()=>{
 const group=(slug,...lines)=>({slug,text:'echo',responses:lines.map(body=>({names:['x'],body}))})
 const pool={x:'x a b echo'}
 const a=group('A','a a echo','a echo','echo')
 const b=group('B','b','c','d')
 assert.equal(mysteries(pool,[b,group('C','a','a')]).length,0)
 const [c]=mysteries(pool,[a,b,group('C','a','a','a')])
 assert.equal(c.clue.word,'a')
 assert.deepEqual(c.clue.hits,[0,3])
 assert.ok(!JSON.stringify(c).includes('a a echo'))
 assert.equal(mysteries({x:'echo'},[a,b]).length,0)
})
test('replaying a case does not replace the first guess',()=>{
 const log=record({},0,1,0)
 assert.deepEqual(record(log,0,0,0),{0:0})
 assert.deepEqual(record(log,1,0,0),{0:0,1:1})
 assert.deepEqual(record(log,2,-1,0),log)
})
