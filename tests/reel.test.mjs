import {test} from 'node:test'
import assert from 'node:assert/strict'
import {samples,previousFrames,previewRoute} from '../src/reel.mjs'
import {readFileSync} from 'node:fs'

test('a measured shortcut follows the same two links, never a custom clue or a duplicate',()=>{
 const {cards}=JSON.parse(readFileSync('examples/published.json')).sets.film
 assert.deepEqual(previewRoute(cards,0,'형사'),{frames:[0,4,1],words:['형사','범인']})
 assert.deepEqual(previewRoute(cards,0,'경찰'),{frames:[0,7,4],words:['경찰','수사']})
 for(const w of ['형사입니다','<a>',null,''])assert.equal(previewRoute(cards,0,w),null)
 for(const i of [-1,45,'0'])assert.equal(previewRoute(cards,i,'형사'),null)
 assert.equal(previewRoute([cards[0],cards[4]],0,'형사'),null)
})

const cards=['헤어질 결심','극한직업','곡성'].map((name,i)=>({
 name,terms:[],total:5,echoes:[{word:['안개','형사','경찰'][i],count:3}]
}))
test('offer measured edits only, respecting extra inherited bans',()=>{
 const [c]=cards
 assert.deepEqual(samples(c,cards,0).map(x=>x.word),['형사','경찰'])
 assert.deepEqual(samples({...c,terms:[{word:'형사'}]},cards,0).map(x=>x.word),['경찰'])
 assert.deepEqual(samples({name:'기타'},cards,0),[])
 assert.deepEqual(samples(c,[c],0),[])
})
test('accept short paths without consecutive duplicates or out-of-range ids',()=>{
 const read=(q,depth=3)=>previousFrames(new URLSearchParams(q),cards,2,depth)
 assert.deepEqual(read('frames=0,1'),[0,1])
 assert.deepEqual(read('frames=0',2),[0])
 assert.deepEqual(read('frames=1,0',2),[])
 for(const q of ['','frames=','frames=1&frames=2','frames=1,1','frames=1,2','frames=3','frames=0,1,2','frames=tag'])assert.deepEqual(read(q),[])
})
