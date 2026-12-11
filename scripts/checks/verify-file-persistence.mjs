import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
process.loadEnvFile('.env');
const base='http://127.0.0.1:3013/dental-admin/api';
const r=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'DentalYR'},body:JSON.stringify({email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})});
if(!r.ok)throw Error('Login failed');const identity=await r.json(),cookie=r.headers.get('set-cookie').split(';')[0],headers={Cookie:cookie,'X-CSRF-Token':identity.csrfToken};
// Optional cleanup is restricted to explicitly supplied fixture IDs.
for(const id of (process.env.CLEANUP_MEDIA_IDS||'').split(',').filter(Boolean)){const r=await fetch(base+'/admin/media/'+id,{method:'DELETE',headers:{...headers,'Content-Type':'application/json'},body:'{}'});if(![200,404].includes(r.status))throw Error('Fixture cleanup failed')}
const ids=[];
async function read(path){for(let i=0;i<20;i++){try{const r=await fetch(base+path,{headers:{Cookie:cookie,Connection:'close'},signal:AbortSignal.timeout(2000)});if(r.ok)return r;}catch{}await new Promise(r=>setTimeout(r,200));}throw Error('API not ready after recreation')}
const digest=async(id)=>{const file=await read('/admin/media/'+id+'/file');if(!file.ok)throw Error('File is unavailable');return createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex')};
try{
 for(const[path,name]of[['backend/assets/documents/patient-guide-demo.pdf','persistence-check.pdf'],['frontend/public/images/doctor1.png','persistence-check.png']]){
  const upload=await fetch(base+'/admin/media/upload',{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream','X-File-Name':name},body:await readFile(path)});if(!upload.ok)throw Error('Upload failed');ids.push((await upload.json()).data.id);
 }
 const before=await Promise.all(ids.map(digest));const metadata=await Promise.all(ids.map(async id=>(await read('/admin/media/'+id)).json()));
 const result=spawnSync('docker',['compose','up','-d','--force-recreate','--no-deps','--wait','api','admin'],{stdio:'inherit'});if(result.status!==0)throw Error('Container recreation failed');
 const me=await read('/auth/me');if(!me.ok||(await me.json()).id!==identity.id)throw Error('Session lost');
 const after=await Promise.all(ids.map(digest));const afterMetadata=await Promise.all(ids.map(async id=>(await read('/admin/media/'+id)).json()));if(JSON.stringify(metadata)!==JSON.stringify(afterMetadata))throw Error('Metadata changed');if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Uploaded bytes changed');
 console.log('PASS: new PDF and processed image bytes, metadata and session survived API/container recreation using the uploads volume');
}finally{
 for(const id of ids){const deleted=await fetch(base+'/admin/media/'+id,{method:'DELETE',headers:{...headers,'Content-Type':'application/json'},body:'{}'});if(!deleted.ok)throw Error('Failed to remove persistence fixture')}
 await fetch(base+'/auth/logout',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'});
}
