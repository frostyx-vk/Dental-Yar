import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
process.loadEnvFile('.env');
const base='http://127.0.0.1:3013/dental-admin/api',name='persistence-booking-'+Date.now(),requestId=randomUUID(),phone='+7999'+String(Date.now()).slice(-7);
const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'DentalYR'},body:JSON.stringify({email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})});if(!login.ok)throw Error('Could not authenticate');
const identity=await login.json(),cookie=login.headers.get('set-cookie').split(';')[0],headers={Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':identity.csrfToken};let id='';
try{
 const data={name,phone,comment:'Temporary persistence fixture',consent:true,sourcePath:'/contacts',requestId};
 const created=await fetch(base+'/public/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(created.status!==202)throw Error('Submission failed');
 const list=await fetch(base+'/admin/bookings?q='+name,{headers}),row=(await list.json()).data[0];id=row.id;
 const updated=await fetch(base+'/admin/bookings/'+id,{method:'PUT',headers,body:JSON.stringify({status:'in_progress',notes:'Persistence fixture',version:row.version})});if(!updated.ok)throw Error('Update failed');const before=await updated.json();
 const restart=spawnSync('docker',['compose','restart','db','api'],{stdio:'inherit'});if(restart.status!==0)throw Error('Restart failed');
 let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+'/health',{signal:AbortSignal.timeout(2000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}if(!ready)throw Error('API unavailable');
 const after=await fetch(base+'/admin/bookings/'+id,{headers});if(!after.ok||JSON.stringify(await after.json())!==JSON.stringify(before))throw Error('Stored booking or session did not persist');
 const retry=await fetch(base+'/public/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(retry.status!==202)throw Error('Retry failed');const rows=await fetch(base+'/admin/bookings?q='+name,{headers});if((await rows.json()).total!==1)throw Error('Retry after restart created a duplicate');
 console.log('PASS: booking, status, internal notes, consent, admin session and submission idempotency survived PostgreSQL/API restart');
}finally{
 if(id){const r=await fetch(base+'/admin/bookings/'+id,{method:'DELETE',headers,body:'{}'});if(!r.ok)throw Error('Fixture cleanup failed')}
 await fetch(base+'/auth/logout',{method:'POST',headers,body:'{}'});
}
