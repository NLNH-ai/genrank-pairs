import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {weeklyFeed} from './weekly-feed.mjs'

// A scheduled installation may keep this program outside the checkout.
const root=process.cwd()
const target='refs/heads/gh-pages'
const file='weekly.txt'

function command(args,{input,index}={}){
 // Keep the API key out of subprocesses, including credential helpers.
 const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}
 delete env.GENRANK_API_KEY
 if(index)env.GIT_INDEX_FILE=index
 const result=spawnSync('git',args,{env,input,cwd:root,windowsHide:true,encoding:'utf8',timeout:60000})
 // Git's stderr can include a credential-bearing URL.
 if(result.status!==0)throw Error('Git '+args[0]+' 실패')
 return result.stdout.trim()
}

function head(git){
 const result=git(['ls-remote','--exit-code','--refs','origin',target])
 if(!/^[a-f0-9]{40}\trefs\/heads\/gh-pages$/.test(result))throw Error('gh-pages 브랜치를 확인할 수 없습니다.')
 return result.slice(0,40)
}

function origin(git){
 if(git(['rev-parse','--show-prefix']))throw Error('저장소 최상위 폴더에서 실행하세요.')
 const expected='https://github.com/NLNH-ai/genrank-pairs.git'
 for(const flags of [[],['--push']]){
   if(git(['remote','get-url',...flags,'--all','origin'])!==expected)throw Error('배포 저장소 주소 불일치')
 }
 return head(git)
}

function readRemote(git,tip){
 git(['fetch','--no-tags','--no-recurse-submodules','--no-write-fetch-head','--refmap=','origin',tip])
 const entry=git(['ls-tree',tip,'--',file])
 if(!/^100644 blob [a-f0-9]{40}\tweekly\.txt$/.test(entry))throw Error('배포된 weekly.txt가 필요합니다.')
 return git(['show',tip+':'+file])
}

// Work from the exact published tree. Never switch branches, stage user
// changes, rebuild the contest entry, or force a push over a concurrent release.
function publish(git,tip,feed,latest){
 const dir=mkdtempSync(join(tmpdir(),'genrank-weekly-'))
 const index=join(dir,'index')
 try{
   git(['read-tree',tip],{index})
   const blob=git(['hash-object','-w','--stdin'],{index,input:JSON.stringify(feed)+'\n'})
   git(['update-index','--cacheinfo','100644',blob,file],{index})
   const tree=git(['write-tree'],{index})
   if(git(['diff-tree','--name-only','-r',tip,tree],{index})!==file)throw Error('배포 파일 목록 불일치')
   const commit=git(['commit-tree',tree,'-p',tip,'-m','Refresh movie recommendations through '+latest],{index})
   if(origin(git)!==tip)throw Error('다른 배포가 먼저 도착했습니다. 다시 실행하세요.')
   git(['push','--no-follow-tags','--recurse-submodules=no','origin',commit+':'+target],{index})
   if(head(git)!==commit)throw Error('gh-pages 갱신 결과를 확인하세요.')
 }finally{
   rmSync(index,{force:true})
   rmSync(index+'.lock',{force:true})
   rmdirSync(dir)
 }
}

export async function runWeekly(args,{key=process.env.GENRANK_API_KEY,request=fetch,git=command,read=readFileSync}={}){
 if(args.length>1||args.length&&!['--publish','--check-local'].includes(args[0]))throw Error('주간 갱신 옵션 오류')
 const tip=origin(git)
 const source=args[0]==='--check-local'?read(join(root,'dist',file),'utf8'):readRemote(git,tip)
 const {feed,missing,changed}=await weeklyFeed(source,key,request)
 const latest=feed.weeks.at(-1).week
 const deploy=args[0]==='--publish'&&changed
 if(deploy)publish(git,tip,feed,latest)
 const status=deploy?'gh-pages 갱신':changed?'변경 확인 · 배포 생략':'변경 없음'
 return latest+' 영화 집계 · '+feed.weeks.length+'주 · '+status+(missing.length?' · 비교 보류 '+missing.join(', '):'')
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href.toLowerCase()===import.meta.url.toLowerCase()){
 runWeekly(process.argv.slice(2)).then(console.log).catch(error=>{
   console.error('주간 영화 갱신 중단 · '+(error.code??error.message))
   process.exitCode=1
 })
}
