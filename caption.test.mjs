import test from 'node:test'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('caption: local workflow, billing guards and recovery',async t=>{
 const dir=await fs.mkdtemp(join(tmpdir(),'es-caption-'))
 const jid='a'.repeat(32), id='b'.repeat(32)
 const job={pid:12,job_id:jid,state:'succeeded',operation:'transcribe_translate',track_id:15,charged_seconds:9}
 let submits=0, deliveries=0,uploads=0,deny=false
 const server=createServer(async(req,res)=>{
 let body=[];for await(const b of req)body.push(b)
 let path=req.url.slice(4)
 const data=body.length&&path!=='upload_v2/part'?JSON.parse(Buffer.concat(body)):null
 const send=v=>res.end(JSON.stringify(v))
 switch(path){
 case 'device':return send({url:'http://127.0.0.1/',secret:'mock'})
 case 'device/poll':return send({token:'test',expires:Date.now()/1000+300})
 case 'upload_v2/init':uploads++;return send({upload_id:id,part_size:1024,total_parts:1})
 case 'upload_v2/status':return send({uploaded_parts:[]})
 case 'upload_v2/part':return send({})
 case 'upload_v2/complete':return send({project_id:12})
 case 'quotes':assert.equal(data.source_language,'en-US');assert.equal(data.operation,'transcribe_translate');assert.equal(data.target_language,'zh-Hans');return send({project_id:data.project_id,operation:data.operation,quote_id:id,eligible:true,usd_cents:0,debit_seconds:9,duration_seconds:9})
 case 'jobs':submits++;assert.equal(data.max_seconds,9);assert.equal(req.headers['idempotency-key'],id);return send({...job,state:'queued'})
 case 'jobs/'+jid:return send(job)
 case 'projects/12/tracks/15':return send({version:'1',track:{translate_language:'zh-Hans'}})
 case 'deliveries':deliveries++;assert.equal(data.content,deliveries===4?'target':'bilingual');assert.equal(data.order,deliveries===2?'translation_first':'original_first');if(deny){res.statusCode=403;return send({error:'export_required'})}
 res.setHeader('Content-Type','application/octet-stream');return res.end('sample')
 default:res.statusCode=404;return send({error:'unknown'})
 }
 })
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(async()=>{server.close();await fs.rm(dir,{recursive:true,force:true})})
 await fs.writeFile(join(dir,'input.mp4'),'sample')
 const base='http://127.0.0.1:'+server.address().port
 await fs.writeFile(join(dir,createHash('sha256').update(base).digest('hex')+'.json'),JSON.stringify({token:'mock-local',expires:Date.now()/1000+300}))
 const run=async(...args)=>{
 const p=spawn(process.execPath,[fileURLToPath(new URL('./easysub.mjs',import.meta.url)),'caption',...args],{cwd:dir,env:{...process.env,EASYSUB_HOME:dir,EASYSUB_TOKEN:'',EASYSUB_API_KEY:'',EASYSUB_API:'http://127.0.0.1:'+server.address().port}})
 p.stdin.end();let s='',err='';p.stdout.on('data',b=>s+=b);p.stderr.on('data',b=>err+=b)
 const [code]=await once(p,'close');assert(s,err);return {code,...JSON.parse(s)}
 }
 const flags=['--from','en-US','--to','zh-Hans','--bilingual']
 assert.equal((await run('input.mp4','--from','en-US','--to','en')).code,1)
 assert.equal(uploads,0)
 const q=await run('input.mp4',...flags);assert.equal(q.submitted,false,JSON.stringify(q))
 assert.equal((await run('12',...flags,'--max-seconds','8')).code,1)
 assert.equal(submits,0)
 deny=true;const failed=await run('12',...flags,'--max-seconds','9')
 assert.equal(failed.error.message,'export_required');assert.equal(failed.job_id,jid)
 deny=false;assert.equal((await run('13','--resume',jid)).code,1)
 assert.equal((await run('12','--resume',jid,'--bilingual','--translation-first')).file,'12.srt')
 assert.equal((await run('12',...flags,'--max-seconds','9')).code,1)
 assert.equal(submits,1)
 assert.equal((await run('input.mp4',...flags,'--max-seconds','9','--format','ass')).bytes,6)
 assert.equal((await run('12','--resume',jid,'--out','target.srt')).file,'target.srt')
 assert.equal(deliveries,4);assert.equal(submits,2)
})
