// Compare question groups for the same entity. Only count a term once per answer.
export function mysteries(pool,questions){
 const cases=[]
 for(const [name,words] of Object.entries(pool)){
   const groups=questions.map(({slug,text,responses})=>({
     slug,text,rows:responses.filter(r=>r.names.includes(name)).map(r=>r.body)
   })).filter(g=>g.rows.length>=3)
   const options=[]
   for(const [i,a] of groups.entries())for(const b of groups.slice(i+1)){
     const both=[a,b]
     const terms=words.split(' ').filter(w=>!name.includes(w)).map(word=>{
       const hits=both.map(g=>g.rows.filter(r=>r.includes(word)).length)
       const echo=both.some(g=>g.text.includes(word))
       const gap=Math.abs(hits[0]/a.rows.length-hits[1]/b.rows.length)
       return {word,hits,echo,gap}
     }).filter(t=>t.hits.some(Boolean)).sort((x,y)=>y.gap-x.gap)
     const clue=terms.find(t=>!t.echo&&t.hits.includes(0)&&Math.max(...t.hits)>=2)
     if(!clue)continue
     const sides=both.map(({text,slug,rows})=>({text,slug,n:rows.length}))
     options.push({name,sides,clue,terms})
   }
   if(options.length)cases.push(options.sort((x,y)=>y.clue.gap-x.clue.gap)[0])
 }
 return cases
}
export function record(log,index,choice,answer){
 const safe={...log}
 if(![0,1].includes(safe[index])&&[0,1].includes(choice))safe[index]=Number(choice===answer)
 return safe
}
