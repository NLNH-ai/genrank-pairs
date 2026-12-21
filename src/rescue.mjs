import {score,solve,lockPair,bestExchange} from './game.mjs'

export function exchange(pairs,a,b){
  const i=pairs.findIndex(pair=>pair.includes(a))
  const j=pairs.findIndex(pair=>pair.includes(b))
  if(i<0||j<0||i===j)return null
  return pairs.map(pair=>pair.map(n=>n===a?b:n===b?a:n))
}

export function readChallenge(board,code){
  if(!/^[0-5]{6}$/.test(code)||new Set(code).size!==6)return null
  const values=Array.from(code,Number)
  const pairs=[values.slice(0,2),values.slice(2,4),values.slice(4,6)]
  return bestExchange(board,pairs)?pairs:null
}

export function discovery(board){
  const locked=lockPair(board)
  const {best}=solve(board)
  const gain=best-locked.ceiling
  const step=bestExchange(board,locked.pairs)
  return {locked,best,gain,oneStep:gain>0&&step?.gain===gain}
}

export function spotlight(boards){
  const stories=boards.map(discovery)
  const eligible=stories.map((s,index)=>({...s,index})).filter(s=>s.oneStep)
  const winner=eligible.sort((a,b)=>b.gain-a.gain)[0]
  return {index:winner?.index??0, traps:stories.filter(s=>s.gain>0).length}
}

export function opening(board,pairs){
  const step=bestExchange(board,pairs)
  if(!step)return null
  const start=score(board,pairs)
  return {start,goal:start+step.gain,pairs}
}
