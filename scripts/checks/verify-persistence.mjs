import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
process.loadEnvFile('.env');
const base='http://127.0.0.1:3013/dental-admin/api';
const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'DentalYR'},body:JSON.stringify({email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})});
if(!login.ok)throw Error('Could not authenticate for persistence verification');
const identity=await login.json(),cookie=login.headers.get('set-cookie').split(';')[0];
const hash=async()=>{const payload=[];for(const path of ['/public/prices','/public/promotions','/public/specialists','/public/directions','/public/stories','/public/reviews','/public/documents','/public/clinic']){const r=await fetch(base+path);if(!r.ok)throw Error('Could not read content');const raw=await r.text();payload.push(raw);if(path==='/public/documents'){for(const d of JSON.parse(raw).data){const file=await fetch('http://127.0.0.1:3013/dental-admin'+d.file);if(!file.ok)throw Error('Document file unavailable');payload.push(createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex'))}}}return createHash('sha256').update(JSON.stringify(payload)).digest('hex')};
const before=await hash();
const restarted=spawnSync('docker',['compose','restart','db','api'],{stdio:'inherit'});if(restarted.status!==0)process.exit(1);
let ready=false;
for(let i=0;i<80;i++){try{const r=await fetch(base+'/health',{signal:AbortSignal.timeout(2000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500));}
if(!ready)throw Error('API did not become ready after restart');
const me=await fetch(base+'/auth/me',{headers:{Cookie:cookie}});
if(!me.ok||(await me.json()).id!==identity.id)throw Error('Admin session did not persist');
if(await hash()!==before)throw Error('Public content changed after restart');
await fetch(base+'/auth/logout',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':identity.csrfToken},body:'{}'});
console.log('PASSED: price, promotions, slider, specialists, directions, stories, reviews, documents, clinic settings, file bytes and admin session preserved after PostgreSQL/API restart.');
