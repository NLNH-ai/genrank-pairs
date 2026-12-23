import {test} from 'node:test'
import assert from 'node:assert/strict'
import {leaders,showtimePlan,validLineup} from '../src/showtime.mjs'
import {openShowtime} from '../public/showtime.mjs'

const titles=['완득이','기적','담보']
const now=Date.parse('2026-12-23T10:00:00Z')
const fixture={theme:'film',name:'장화, 홍련',url:'https://example.test/#family=3,4,6'}

test('use plurality after two votes, retaining all tied leaders in ballot order',()=>{
 assert.equal(validLineup(titles),true)
 assert.equal(validLineup(['하나',,'셋']),false)
 assert.deepEqual(leaders(titles,[1,2,2]),['기적','담보'])
 assert.deepEqual(leaders(titles,[1,1,1]),titles)
 assert.deepEqual(leaders(titles.slice(1),[0,2]),['담보'])
 assert.deepEqual(leaders(titles,[5,4,3]),['완득이'])
 for(const invalid of [[0,1,0],[0,0],[0,-1,3],[3,'2',4],[1,1,0.1],[1,,2],null,[2,Number.MAX_SAFE_INTEGER,0]])
   assert.equal(leaders(titles,invalid),null)
 for(const invalid of [null,[],['a'],['a','a'],['a',''],['a','b','c','d'],['a',null],['a','\nb']])
   assert.equal(leaders(invalid,[1,1]),null)
})

test('KST event starts on the corresponding UTC day, with escaped text and puzzle URL',()=>{
 const {text,ics}=showtimePlan({...fixture,when:'2027-01-01T00:30'},now)
 assert.match(text,/2027-01-01 \(금\) 00:30 한국 시간/)
 assert.ok(ics.includes('DTSTART:20261231T153000Z\r\n'))
 assert.ok(ics.includes('DTSTAMP:20261223T100000Z\r\n'))
 assert.ok(ics.includes('SUMMARY:영화 모임 〈장화\\, 홍련〉\r\n'))
 assert.ok(ics.includes('URL:'+fixture.url+'\r\n'))
 assert.match(ics,/^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/)
 assert.match(ics,/UID:[a-z0-9-]+@jjakkung\.invalid\r\n/)
 assert.ok(ics.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'))
 assert.doesNotMatch(ics,/ATTENDEE|METHOD:REQUEST|VALARM/)
})

test('long Korean text folds safely and unfolds without losing characters',()=>{
 const name='보드게임'.repeat(16)+';예시\\'
 const {ics}=showtimePlan({name,theme:'play',when:'2028-02-29T01:10'},now)
 for(const l of ics.split('\r\n'))assert.ok(Buffer.byteLength(l)<=75)
 assert.ok(ics.replaceAll('\r\n ','').includes('보드게임 모임 〈'+'보드게임'.repeat(16)+'\\;예시\\\\〉'))
})

test('undated plans are copyable, invalid times and untrusted links stay out of calendar',()=>{
 assert.deepEqual(showtimePlan({name:'스팟 잇!',theme:'play'}),{text:'보드게임 모임 〈스팟 잇!〉',ics:null})
 for(const url of ['javascript:alert(1)','https://a:b@example.test/#x','http://example.test/#x','https://example.test/']){
   const plan=showtimePlan({...fixture,when:'2026-12-23T19:01',url},now)
   assert.doesNotMatch(plan.ics,/URL:/)
   assert.equal(plan.text.split('\n').length,2)
 }
 for(const when of ['2026-12-23T19:00','2027-02-29T12:00','2027-04-31T19:00','2027-02-01T24:00','2099-11-22T99:89',null,0,'bad'])
   assert.equal(showtimePlan({...fixture,when},now),null)
 for(const change of [{theme:'unknown'},{name:'A\r\nB'},{name:'<b>'},{name:''}])assert.equal(showtimePlan({...fixture,...change}),null)
 assert.equal(showtimePlan(fixture,NaN),null)
})

function ballot(t){
 const download=t.mock.fn()
 function createElement(){
   return {
     children:[],validity:{},value:'',setAttribute(){},select(){},click:download,
     append(...els){this.children.push(...els)},
     replaceChildren(...els){this.children=els},
     showModal(){this.open=true},close(){this.onclose()},
     remove(){body.children=[]},focus(){document.activeElement=this}
   }
 }
 const body=createElement(),trigger=createElement()
 function find(id,root=body){
   if(root.id===id)return root
   for(const item of root.children){
     const el=find(id,item)
     if(el)return el
   }
 }
 const doc={body,activeElement:trigger,getElementById:find,createElement}
 const writeText=t.mock.fn()
 for(const [name,value] of Object.entries({document:doc,navigator:{clipboard:{writeText}}})){
   const saved=Object.getOwnPropertyDescriptor(globalThis,name)
   Object.defineProperty(globalThis,name,{configurable:true,value})
   t.after(()=>{
     if(saved)Object.defineProperty(globalThis,name,saved)
     else delete globalThis[name]
   })
 }
 const open=options=>openShowtime({...fixture,names:titles,week:'2026-12-20',...options})
 return {find,open,trigger,download,writeText}
}

test('가림 화면에는 선택이 보이지 않고 동점인 후보만 다시 고른다',async t=>{
 const {find,open,trigger}=ballot(t)
 open()
 open()
 assert.equal(document.body.children.length,1)
 assert.equal(document.activeElement,find('voteStep'))
 assert.equal(find('votePrivacy'),undefined)
 find('voteChoices').children[0].onclick()
 for(const id of ['voteChoices','voteCounts','closeVote'])assert.equal(find(id),undefined)
 find('passVote').onclick()
 find('voteChoices').children[2].onclick()
 find('closeVote').onclick()
 assert.deepEqual(find('tieChoices').children.map(el=>el.textContent),['완득이','담보'])
 find('tieChoices').children[1].onclick()
 assert.equal(find('voteWinner').textContent,'담보')
 assert.equal(find('savedChoice'),undefined)
 assert.equal(find('returnToHall'),undefined)
 assert.equal(find('saveCalendar').hidden,true)
 navigator.clipboard=null
 await find('copyPlan').onclick()
 assert.match(find('manualPlan').value,/담보/)
 assert.equal(document.activeElement,find('manualPlan'))
 find('showtimeClose').onclick()
 assert.equal(document.activeElement,trigger)
 open()
 find('voteChoices').children[1].onclick()
 assert.equal(find('closeVote'),undefined)
})

test('세 명의 득표를 집계해 최다 득표작의 일정만 복사하고 내려받는다',async t=>{
 const {find,open,download,writeText}=ballot(t)
 t.mock.timers.enable({apis:['setTimeout']})
 open()
 for(const i of [0,1,1]){
   find('passVote')?.onclick()
   find('voteChoices').children[i].onclick()
 }
 find('closeVote').onclick()
 assert.equal(find('voteWinner').textContent,'기적')
 const input=find('showWhen')
 input.value='2001-01-01T01:23'
 input.oninput()
 assert.equal(find('copyPlan').disabled,true)
 input.value='2099-01-01T01:23'
 input.oninput()
 assert.equal(find('saveCalendar').hidden,false)
 await find('copyPlan').onclick()
 assert.match(writeText.mock.calls[0].arguments[0],/기적〉\n2099-01-01/)
 assert.equal(download.mock.callCount(),0)
 find('saveCalendar').onclick()
 assert.equal(download.mock.callCount(),1)
 t.mock.timers.tick(30000)
 t.mock.method(URL,'createObjectURL',()=>{throw Error('unavailable')})
 find('saveCalendar').onclick()
 assert.match(find('planStatus').textContent,/문구를 복사/)
})

test('동점 해소 전에는 저장하지 않고 최종 선택의 이름만 한 번 전달한다',t=>{
 const {find,open}=ballot(t)
 const message='가족 기록에 <기적>을 저장했어요.'
 const onWinner=t.mock.fn(()=>message)
 const onReturn=t.mock.fn(()=>find('showtime'))
 open({onWinner,onReturn})
 assert.match(find('votePrivacy').textContent,/최종 선택만 이 기기에 저장.*각자의 표는 남지 않/)
 find('voteChoices').children[0].onclick()
 find('passVote').onclick()
 assert.equal(find('votePrivacy'),undefined)
 find('voteChoices').children[1].onclick()
 find('closeVote').onclick()
 assert.equal(onWinner.mock.callCount(),0)
 const choices=find('tieChoices').children
 choices[1].onclick()
 choices[0].onclick()
 assert.equal(onWinner.mock.callCount(),1)
 assert.deepEqual(onWinner.mock.calls[0].arguments,['기적'])
 assert.equal(find('voteWinner').textContent,'기적')
 assert.equal(find('savedChoice').textContent,message)
 assert.equal(find('savedChoice').children.length,0)
 assert.equal(onReturn.mock.callCount(),0)
 find('returnToHall').onclick()
 assert.equal(onReturn.mock.callCount(),1)
 assert.equal(onReturn.mock.calls[0].result,undefined)
 assert.equal(find('showtime'),undefined)
})

test('보드게임 결과 저장 실패 후에도 약속을 복사하고 일정을 저장할 수 있다',async t=>{
 const {find,open,trigger,download,writeText}=ballot(t)
 t.mock.timers.enable({apis:['setTimeout']})
 const onWinner=t.mock.fn(()=>{throw Error('private storage details')})
 const onReturn=t.mock.fn()
 open({names:['스팟 잇!','할리갈리'],theme:'play',onWinner,onReturn})
 find('voteChoices').children[0].onclick()
 find('passVote').onclick()
 find('voteChoices').children[0].onclick()
 const done=find('closeVote')
 done.onclick()
 done.onclick()
 assert.deepEqual(onWinner.mock.calls.map(c=>c.arguments),[['스팟 잇!']])
 assert.match(find('savedChoice').textContent,/저장하지 못했어요/)
 assert.doesNotMatch(find('savedChoice').textContent,/private/)
 const input=find('showWhen')
 input.value='2099-01-01T01:23'
 input.oninput()
 await find('copyPlan').onclick()
 assert.match(writeText.mock.calls[0].arguments[0],/보드게임 모임 〈스팟 잇!〉/)
 find('saveCalendar').onclick()
 assert.equal(download.mock.callCount(),1)
 t.mock.timers.tick(30000)
 find('showtimeClose').onclick()
 assert.equal(document.activeElement,trigger)
 assert.equal(onReturn.mock.callCount(),0)
})

test('결과 저장을 확인하지 못하거나 가족 기록 열기에 실패해도 원래 초점으로 돌아간다',t=>{
 const {find,open,trigger}=ballot(t)
 open({onWinner:()=>undefined,onReturn:()=>{throw Error('blocked')}})
 find('voteChoices').children[2].onclick()
 find('passVote').onclick()
 find('voteChoices').children[2].onclick()
 find('closeVote').onclick()
 assert.match(find('savedChoice').textContent,/확인할 수 없어요/)
 find('returnToHall').onclick()
 assert.equal(document.activeElement,trigger)
})
