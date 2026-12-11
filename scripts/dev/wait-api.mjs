const url=process.env.API_HEALTH_URL||'http://127.0.0.1:3013/dental-admin/api/health';let ready=false;
for(let i=0;i<80;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(2000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,500))}if(!ready)throw Error('API did not become ready');
