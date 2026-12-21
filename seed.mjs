import {createHash} from 'node:crypto'
import {openAsBlob} from 'node:fs'
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {buildBuiltinIndex} from './server/builtin-asset-index.mjs'
import {cloudinaryManifest} from './server/cloudinary-assets.mjs'

const root = import.meta.dirname
const {files} = await buildBuiltinIndex(root)
const entries = Object.values(files)
const resourceType = type => type.startsWith('image/') ? 'image' : /^(video|audio)\//.test(type) ? 'video' : 'raw'
if (process.argv.includes('--dry-run')) {
  console.log(JSON.stringify({assets:entries.length,types:Object.groupBy(entries.map(({type})=>type), type=>resourceType(type))}, (key,value)=>Array.isArray(value)?value.length:value))
  process.exit(0)
}

const url = new URL(process.env.CLOUDINARY_URL || 'cloudinary://missing')
const cloud = url.hostname, key = decodeURIComponent(url.username), secret = decodeURIComponent(url.password)
if (url.protocol !== 'cloudinary:' || !/^[a-z0-9_-]+$/i.test(cloud) || !key || !secret) {
  throw new Error('Set CLOUDINARY_URL in .env before running the asset seed.')
}
const links = await readFile(cloudinaryManifest,'utf8').then(JSON.parse).catch(error=>{
  if(error.code==='ENOENT')return {}
  throw error
})
await mkdir(path.dirname(cloudinaryManifest),{recursive:true})
let uploaded=0
for (const entry of entries) {
  if (links[entry.key]?.startsWith('https://res.cloudinary.com/'+cloud+'/')) continue
  const type=resourceType(entry.type)
  const digest=createHash('sha256').update(entry.key).digest('hex')
  const id='captainhub-personal/builtins/'+digest+(type==='raw'?path.extname(entry.file):'')
  const timestamp=String(Math.floor(Date.now()/1000))
  const fields={overwrite:'false',public_id:id,timestamp}
  const signature=createHash('sha256').update(Object.entries(fields).map(([name,value])=>name+'='+value).join('&')+secret).digest('hex')
  const form=new FormData()
  for(const [name,value] of Object.entries({...fields,api_key:key,signature}))form.set(name,value)
  form.set('file',await openAsBlob(path.join(root,entry.file),{type:entry.type}),path.basename(entry.file))
  const response=await fetch('https://api.cloudinary.com/v1_1/'+cloud+'/'+type+'/upload',{method:'POST',body:form,signal:AbortSignal.timeout(120_000)})
  const result=await response.json()
  if(!response.ok||!result.secure_url?.startsWith('https://res.cloudinary.com/'+cloud+'/')){
    throw new Error('Cloudinary upload failed for '+entry.file+' (HTTP '+response.status+'). Check the account, asset type, and upload limits.')
  }
  links[entry.key]=result.secure_url
  const temp=cloudinaryManifest+'.tmp'
  await writeFile(temp,JSON.stringify(links))
  await rename(temp,cloudinaryManifest)
  uploaded++
  if(uploaded%25===0)console.log('Uploaded '+uploaded+' assets')
}
console.log(JSON.stringify({assets:entries.length,uploaded}))
