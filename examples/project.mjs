// Node 22+. No job submission. Supply a project key via a secret manager.
import {writeFile} from 'node:fs/promises'
const [project,track,out]=process.argv.slice(2)
const key=process.env.EASYSUB_API_KEY
const valid=s=>/^[1-9]\d*$/.test(s)&&Number.isSafeInteger(+s)
if(!key||!valid(project)|| (track!==undefined && (!valid(track)||!out?.endsWith('.srt'))))
  throw Error('Set EASYSUB_API_KEY and run node project.mjs PROJECT [TRACK output.srt]')
async function request(path,body,binary=false){
  const r=await fetch('https://easyssub.com/developer-api/v1/'+path,{
    method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(30000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!r.ok)throw Error('HTTP '+r.status+' on '+path)
  if(!binary)return r.json()
  if(!r.headers.get('content-type')?.startsWith('application/octet-stream'))throw Error('Unexpected download')
  return new Uint8Array(await r.arrayBuffer())
}
console.log(await request('balance'))
if(!track){
  console.log(await request('quotes',{operation:'transcribe_translate',project_id:+project,source_language:'en-US',target_language:'zh-Hans'}))
}else{
  const {version}=await request('projects/'+project+'/tracks/'+track)
  const data=await request('deliveries',{project_id:+project,track_id:+track,version,format:'srt',content:'bilingual',order:'original_first'},true)
  if(!data.length)throw Error('Empty download')
  await writeFile(out,data,{flag:'wx',mode:0o600})
  console.log('Saved',out)
}
