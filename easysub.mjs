#!/usr/bin/env node
import fs from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { setTimeout as sleep } from 'node:timers/promises'
import { createHash, randomBytes } from 'node:crypto'
import { createReadStream } from 'node:fs'

const help = 'EasySub CLI · Sign in with easysub login\n'+
'  login [--code-stdin] | logout | balance | projects | tracks PROJECT\n'+
  '  upload VIDEO.mp4 (approve one new project in the workbench)\n  generate PROJECT --from en-US [--to zh-Hans] [--max-seconds 15]\n'+
'  translate PROJECT --track ID --to zh-Hans [--max-seconds 15]\n  status JOB\n'+
'  download PROJECT --track ID --format srt --out FILE [--content source|target|bilingual] [--translation-first]\n'+
'Without --max-seconds, generate and translate only quote.'
const options = Object.fromEntries(['from','to','track','max-seconds','format','out','content'].map(k=>[k,{type:'string'}]))
for (const k of ['code-stdin','translation-first','help']) options[k]={type:'boolean'}
const assert = (condition,msg)=>{ if (!condition) throw Error(msg) }
function number(s) {
  assert(/^[1-9]\d*$/.test(s) && Number.isSafeInteger(Number(s)),'Expected a positive integer')
  return Number(s)
}
const hash = bytes=>createHash('sha256').update(bytes).digest('hex')
async function main() {
  const {positionals:[cmd,arg,...rest],values:v}=parseArgs({allowPositionals:true,options})
  if (!cmd || v.help || cmd==='help') return console.log(help)
  const allowed = {login:['code-stdin'],balance:[],projects:[],tracks:[],logout:[],upload:[],status:[],
    generate:['from','to','max-seconds'],translate:['track','to','max-seconds'],
    download:['track','content','format','out','translation-first']}
  assert(Object.hasOwn(allowed,cmd) && Object.keys(v).every(k=>allowed[cmd].includes(k)) &&
    !rest.length && Boolean(arg)===!['login','balance','projects','logout'].includes(cmd),'Invalid arguments. See --help')
  const base=process.env.EASYSUB_API || 'https://easyssub.com/developer-api'
  assert(base==='https://easyssub.com/developer-api' || /^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(base),'Use EasySub HTTPS or a loopback test server')
  const dir=process.env.EASYSUB_HOME || join(homedir(),base.startsWith('https:')?'.easysub':'.easysub-dev')
  const file=join(dir,hash(base)+'.json')
  let token
  async function call(route,data,extra={},binary=false) {
    const video=Buffer.isBuffer(data)
    const response=await fetch(base+'/v1/'+route,{
      method:data?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(route.endsWith('/complete')?900000:120000),
      headers:{...(token?{Authorization:'Bearer '+token}:{}),
        'Content-Type':video?'video/mp4':'application/json',...extra},
      body:video?data:JSON.stringify(data)})
    if(binary && response.ok){
      assert(response.headers.get('content-type')?.startsWith('application/octet-stream'),'Bad attachment')
      return Buffer.from(await response.arrayBuffer())
    }
    const value=await response.json().catch(()=>{throw Error('Unexpected gateway response (HTTP '+response.status+')')})
    assert(response.ok,value.error || 'HTTP '+response.status)
    return value
  }
  if(cmd==='login'){
    let session
    if(v['code-stdin']){
      assert(!process.stdin.isTTY,'Pipe a single-use authorization code to stdin')
      let code=''
      for await(const b of process.stdin){ code+=b; assert(code.length<256,'Invalid code') }
      session=await call('session',{code:code.trim()})
    }else{
      const device=await call('device',{})
      console.error('Approve in your signed-in workbench:',device.url)
      for(let i=0;i<300;i++){
        await sleep(2000)
        session=await call('device/poll',{secret:device.secret})
        if(session.token) break
      }
      assert(session?.token,'Authorization expired')
    }
    await fs.mkdir(dir,{recursive:true,mode:0o700})
    const tmp=file+'.'+process.pid
    await fs.writeFile(tmp,JSON.stringify(session),{mode:0o600,flag:'wx'})
    await fs.rename(tmp,file)
    return {authorized:true,expires:session.expires}
  }
  const productionUpload=cmd==='upload' && base.startsWith('https:')
  const injected=productionUpload ? randomBytes(32).toString('hex') : process.env.EASYSUB_API_KEY || process.env.EASYSUB_TOKEN
  const session=injected ? {token:injected,expires:Infinity} :
    JSON.parse(await fs.readFile(file,'utf8').catch(()=>{throw Error('Login required')}))
  token=session.token
  if(cmd==='logout'){
    assert(!/^es_(test|live)_/.test(token),'Revoke this key in Developer Center and unset EASYSUB_API_KEY')
    try { if(session.expires>Date.now()/1000) await call('logout',{}) }
    finally { if(!process.env.EASYSUB_TOKEN) await fs.unlink(file) }
    return {logged_out:true}
  }
  assert(session.expires>Date.now()/1000,'Login expired')
  if(['projects','balance'].includes(cmd)) return call(cmd)
  if(cmd==='status'){
    assert(/^[a-f0-9]{32}$/.test(arg),'Invalid job')
    return call('jobs/'+arg)
  }
  if(cmd==='upload'){
    const stat=await fs.stat(arg)
    assert(stat.isFile() && /\.mp4$/i.test(arg) && stat.size>0,'Expected a nonempty MP4')
    assert(!productionUpload || stat.size<=4*1024**3,'Maximum upload: 4 GiB')
    const sha=createHash('sha256')
    for await(const block of createReadStream(arg)) sha.update(block)
    const checksum=sha.digest('hex')
    if(productionUpload){
      console.error('Approve only your own upload. Check file size and SHA-256:',stat.size,checksum)
      console.error('https://easyssub.com/workspaces/developer-center#upload.'+hash(token)+'.'+stat.size+'.'+checksum)
    }
    let init
    for(let attempt=0; ;attempt++){
      try {init=await call('upload_v2/init',{size:stat.size,sha256:checksum});break}
      catch(e){
        if(!productionUpload || e.message!=='upload_403' || attempt>=119)throw e
        await sleep(2500)
      }
    }
    const id=init.upload_id
    assert(/^[a-f0-9]{32}$/.test(id) && init.part_size>0 && init.part_size<=32*1024*1024,'Bad upload session')
    const {uploaded_parts}=await call('upload_v2/status',{upload_id:id})
    const present=new Set(uploaded_parts)
    const file=await fs.open(arg,'r')
    try{
      for(let i=0;i<Math.ceil(stat.size/init.part_size);i++){
        if(present.has(i+1))continue
        const offset=i*init.part_size
        const bytes=Buffer.alloc(Math.min(init.part_size,stat.size-offset))
        assert((await file.read(bytes,0,bytes.length,offset)).bytesRead===bytes.length,'File changed during upload')
        for(let attempt=1;;attempt++){
          try{
            await call('upload_v2/part',bytes,{'X-Upload-Id':id,'X-Part-Number':String(i+1),'X-Content-SHA256':hash(bytes)})
            break
          }catch(e){ if(attempt>=3)throw e; await sleep(attempt*1000) }
        }
        console.error('Uploaded part',i+1,'of',init.total_parts)
      }
    }finally{await file.close()}
    const result=await call('upload_v2/complete',{upload_id:id})
    if(productionUpload)console.error('Run easysub login and select the new project #'+result.project_id)
    return result
  }
  const project_id=number(arg)
  const path='projects/'+project_id+'/tracks'
  if(cmd==='tracks') return call(path)
  let spec={project_id,operation:v.to?'transcribe_translate':'transcribe',source_language:v.from}
  if(cmd==='generate') assert(v.from,'Specify --from')
  else {
    const track_id=number(v.track)
    const {track,version}=await call(path+'/'+track_id)
    if(cmd==='download'){
      assert(v.out && ['srt','ass','txt','vtt'].includes(v.format),'Specify --format and --out')
      const content=v.content || (track.translate_language?'bilingual':'source')
      const blob=await call('deliveries',{project_id,track_id,version,content,format:v.format,
        order:v['translation-first']?'translation_first':'original_first'},{},true)
      assert(blob.length,'Empty file')
      await fs.writeFile(v.out,blob,{flag:'wx',mode:0o600})
      return {file:v.out,bytes:blob.length,sha256:hash(blob)}
    }
    assert(v.to,'Specify --to')
    spec={project_id,operation:'translate_track',source_language:track.original_language,
      target_language:v.to,track_id,version}
  }
  if(v.to) spec.target_language=v.to
  const quote=await call('quotes',spec)
  if(v['max-seconds']===undefined) return quote
  const cap=v['max-seconds']==='0'?0:number(v['max-seconds'])
  assert(quote.eligible && quote.usd_cents===0 && quote.debit_seconds<=cap,quote.reason || 'Quote exceeds cap')
  console.error('Quote',quote.debit_seconds,'seconds')
  const body={quote_id:quote.quote_id,max_seconds:quote.debit_seconds}
  let job=await call('jobs',body,{'Idempotency-Key':quote.quote_id})
  const until=Date.now()+Math.max(300000,Math.min(29100000,(Number(quote.duration_seconds)||0)*2000+300000))
  let previous=''
  while(['queued','running'].includes(job.state)){
    const line=[job.job_id,job.phase,job.progress+'%'].join(' ')
    if(previous!==line) console.error(line)
    previous=line
    assert(Date.now()<until,'Still running. Check status '+job.job_id)
    await sleep(quote.duration_seconds>300?4000:700)
    job=await call('jobs/'+job.job_id)
  }
  if(job.state!=='succeeded') process.exitCode=1
  return job
}
main().then(result=>{if(result)console.log(JSON.stringify(result))})
.catch(e=>{console.error(e.message); process.exitCode=1})

