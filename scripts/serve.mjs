import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.xml':'application/xml','.txt':'text/plain','.mp4':'video/mp4'}
export function serve(dir,port){
 if(!['preview','dist','live','showcase/offline'].includes(dir))throw Error('지원하는 빌드 경로가 아닙니다.')
 return createServer(async(req,res)=>{
   const path=req.url.split('?')[0]
   const file=path==='/'?'/index.html':path
   try{
    if(!/^\/(type\/(files\/)?)?[\w-]+\.[\w]+$/.test(file)||!types[extname(file)]) throw Error()
    const data=await readFile(dir+file)
    res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'})
    res.end(data)
   }catch{
    res.writeHead(404,{'Content-Type':'text/html;charset=utf-8'})
    res.end('<p>문제를 불러오지 못했어요. <a href="/">첫 문제로 돌아가기</a></p>')
   }
 }).listen(port,'127.0.0.1')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4717)
 serve(process.argv[2],port).on('listening',()=>console.log('http://127.0.0.1:'+port))
}
