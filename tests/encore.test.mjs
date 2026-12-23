import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encore,souvenir} from '../src/encore.mjs'

const roster={film:['A','B','C','D','E'],play:['Y','Z']}
test('only yesterday, no prior clue or custom fields in the record',()=>{
 const record=souvenir('film',['A','B','C'],31)
 assert.deepEqual(Object.keys(record),['theme','titles','day'])
 assert.equal(encore(record,roster,31),null)
 assert.equal(encore(record,roster,33),null)
 const {options}=encore(record,roster,32)
 assert.deepEqual(options.sort(),['B','D','E'])
 assert.equal(encore(record,{film:['A','C','D','E']},32),null)
 assert.equal(encore(record,{},32),null)
 assert.equal(encore(souvenir('play',['Y','Z','Y'],31),roster,32),null)
})
test('skip incomplete or malformed entries',()=>{
 for(const value of [null,{},['A'],['A','A','B'],['A','','C'],['A',7,'B'],['A','B','a'.repeat(81)]]){
   assert.equal(souvenir('film',value,31),null)
   assert.equal(encore({theme:'film',titles:value,day:31},roster,32),null)
 }
 assert.equal(souvenir('bogus',['A','B','C'],1),null)
 assert.equal(souvenir('film',['A','B','C'],NaN),null)
})
