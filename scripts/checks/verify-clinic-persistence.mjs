import {spawnSync} from 'node:child_process';
process.loadEnvFile('.env');
const base='http://127.0.0.1:3013/dental-admin/api';
const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'DentalYR'},body:JSON.stringify({email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})});if(!login.ok)throw Error('Could not authenticate');
const identity=await login.json(),cookie=login.headers.get('set-cookie').split(';')[0],headers={Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':identity.csrfToken};
async function read(){const r=await fetch(base+'/admin/settings/clinic',{headers});if(!r.ok)throw Error('Settings unavailable');return(await r.json()).data;}
const original=await read();
try{
 const update=await fetch(base+'/admin/settings/clinic',{method:'PUT',headers,body:JSON.stringify({...original,name:'Persistence clinic '+Date.now()})});if(!update.ok)throw Error('Update failed');const saved=(await update.json()).data;
 const before=await(await fetch(base+'/public/clinic')).text();
 const restart=spawnSync('docker',['compose','restart','db','api'],{stdio:'inherit'});if(restart.status!==0)throw Error('Restart failed');
 let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+'/health',{signal:AbortSignal.timeout(2000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}if(!ready)throw Error('API did not start');
 if(JSON.stringify(await read())!==JSON.stringify(saved))throw Error('Settings or session did not persist');
 if(await(await fetch(base+'/public/clinic')).text()!==before)throw Error('Public settings changed after restart');
 const stale=await fetch(base+'/admin/settings/clinic',{method:'PUT',headers,body:JSON.stringify(original)});if(stale.status!==409)throw Error('Version protection did not survive restart');
 console.log('PASS: modified clinic settings, public contacts, session and edit version survive PostgreSQL/API restart');
}finally{
 const current=await read();const restore=await fetch(base+'/admin/settings/clinic',{method:'PUT',headers,body:JSON.stringify({...original,version:current.version})});if(!restore.ok)throw Error('Could not restore original clinic settings');
 await fetch(base+'/auth/logout',{method:'POST',headers,body:'{}'});
}
