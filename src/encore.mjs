// Retain the last complete reel on this device, without the text of a note.
export function souvenir(theme,titles,day){
 if(!['film','play'].includes(theme)||!Number.isSafeInteger(day)||!Array.isArray(titles)||titles.length!==3)return null
 if(titles.some((name,i)=>typeof name!=='string'||!name.trim()||name.length>80||name===titles[i+1]))return null
 return {theme,titles,day}
}

export function encore(record,roster,today){
 if(!record||!Number.isSafeInteger(today)||record.day!==today-1)return null
 const {theme,titles,day}=record
 if(!souvenir(theme,titles,day))return null
 const choices=roster[theme]?.filter(n=>!titles.includes(n))
 if(!choices||choices.length<2||titles.some(n=>!roster[theme].includes(n)))return null
 const start=Math.abs(today)%choices.length
 const options=[choices[start],choices[(start+1)%choices.length]]
 options.splice(Math.abs(today)%3,0,titles[1])
 return {theme,options,titles}
}
