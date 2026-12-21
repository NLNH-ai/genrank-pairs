import {readFile,writeFile} from 'node:fs/promises'
import {menus,compactResponse,assemble} from '../src/lunch.mjs'

export async function loadOrders(latest,key){
 const weeks=[]
 for(let i=0;i<4;i++){
   const week=new Date(Date.parse(latest)-i*604800000).toISOString().slice(0,10)
   const parts=[]
   for(const menu of menus){
     const path='.cache/order-v1-'+menu.slug+'-'+week+'.json'
     let part=await readFile(path,'utf8').then(JSON.parse).catch(()=>null)
     if(!part){
       const response=await fetch('https://www.genrank.com/api/v2/questions/'+menu.slug+'/results?language=ko&week='+week,{
         headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(12000)
       })
       if(!response.ok)throw Error('질문 API 오류 '+response.status)
       part=compactResponse(await response.json(),menu,week)
       await writeFile(path,JSON.stringify(part))
     }
     parts.push(part)
   }
   weeks.push({week,parts})
 }
 return assemble(weeks)
}
