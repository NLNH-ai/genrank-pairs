import test from 'node:test'
import assert from 'node:assert/strict'
import {monitor} from '../public/health.mjs'

const week='2026-12-20'
const valid={count:15,week,status:'ok'}
function fixture(t,request){
 const span={textContent:''}
 const health={hidden:true,querySelector:()=>span}
 const retry={disabled:false}
 const start=()=>monitor(id=>({health,retry})[id],week+' 시작 주',week)
 const connection=new EventTarget()
 const network={onLine:true}
 const globals={window:connection,location:{protocol:'https:'},navigator:network,fetch:t.mock.fn(request)}
 for(const [name,value] of Object.entries(globals)){
  const saved=Object.getOwnPropertyDescriptor(globalThis,name)
  Object.defineProperty(globalThis,name,{configurable:true,value})
  t.after(()=>{
   if(saved)Object.defineProperty(globalThis,name,saved)
   else delete globalThis[name]
  })
 }
 return {health,span,retry,start,network,connection}
}

test('측정 자료가 잘못돼도 게임 페이지에 현재 주차와 복구 방법을 남긴다',async t=>{
 let response
 const {start,health,retry,span}=fixture(t,async()=>response)
 for(const [body,message] of [
  ['',/비어 있어요/],['   ',/비어 있어요/],[null,/비어 있어요/],[{},/비어 있어요/],
  [{...valid,count:0},/비어 있어요/],[{...valid,count:-1},/형식/],
  [{...valid,count:'2'},/형식/],['<html>SECRET</html>',/형식/],
  [{...valid,week:'2026-12-27'},/이번 판을 마치고 새로고침/],
  [{...valid,status:'empty'},/새 측정 결과가 없어요/],
  [{...valid,status:'slow'},/GenRank 응답이 늦어/],
  [{...valid,status:'failed'},/갱신에 실패/],
  [{...valid,status:'constructor'},/상태를 알 수 없어요/],
  [new Response('SECRET',{status:503}),/HTTP 503/]
 ]){
  response=body instanceof Response?body:typeof body==='string'?new Response(body):Response.json(body)
  await (retry.onclick??start)()
  assert.equal(health.hidden,false)
  assert.equal(retry.disabled,false)
  assert.match(span.textContent,message)
  assert.match(span.textContent,/2026-12-20 시작 주 문제로 계속/)
  assert.doesNotMatch(span.textContent,/SECRET/)
 }
 response=Response.json(valid)
 await retry.onclick()
 assert.equal(health.hidden,true)
 assert.equal(span.textContent,'')
})

test('1.5초 지연, 6.5초 중단, 중복 확인 방지 후 수동 재시도',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 let attempts=0
 const {start,health,retry,span}=fixture(t,async(url,{signal})=>{
  if(++attempts>1)return Response.json(valid)
  return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
 })
 const result=start()
 assert.equal(retry.disabled,true)
 await retry.onclick()
 assert.equal(fetch.mock.callCount(),1)
 t.mock.timers.tick(1499)
 assert.equal(health.hidden,true)
 t.mock.timers.tick(1)
 assert.match(span.textContent,/늦어져요/)
 t.mock.timers.tick(5000)
 await result
 assert.match(span.textContent,/시간이 초과/)
 assert.equal(retry.disabled,false)
 await retry.onclick()
 assert.equal(health.hidden,true)
})

test('오프라인이었다가 연결되면 한 번만 새로 확인하고 경고를 지운다',async t=>{
 const {start,health,retry,span,network,connection}=fixture(t,async()=>{
  if(!network.onLine)throw Error('SECRET')
  return Response.json(valid)
 })
 network.onLine=false
 await start()
 assert.match(span.textContent,/오프라인/)
 assert.doesNotMatch(span.textContent,/SECRET/)
 network.onLine=true
 connection.dispatchEvent(new Event('online'))
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(health.hidden,true)
 assert.equal(retry.disabled,false)
 connection.dispatchEvent(new Event('online'))
 assert.equal(fetch.mock.callCount(),2)
 const [url,options]=fetch.mock.calls[1].arguments
 assert.equal(url,'measurement.txt')
 assert.equal(options.cache,'no-store')
})

test('통신 오류 후 수동 복구하면 연결 이벤트로 중복 요청하지 않는다',async t=>{
 let attempts=0
 const {start,health,span,retry,connection}=fixture(t,async()=>{
  if(++attempts===1)throw Error('SECRET')
  return Response.json(valid)
 })
 await start()
 assert.match(span.textContent,/불러오지 못했어요/)
 await retry.onclick()
 connection.dispatchEvent(new Event('online'))
 assert.equal(fetch.mock.callCount(),2)
 assert.equal(health.hidden,true)
})

test('파일로 연 연습 화면은 네트워크를 사용하지 않는다',async t=>{
 const {start}=fixture(t,()=>{})
 location.protocol='file:'
 await start()
 assert.equal(fetch.mock.callCount(),0)
})
