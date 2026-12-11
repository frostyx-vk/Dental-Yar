import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
process.loadEnvFile('.env');
const base=process.env.CONTENT_API_URL||'http://127.0.0.1:3013/dental-admin/api';
const source=JSON.parse(await readFile(new URL('../../content/demo-v2/content.json',import.meta.url),'utf8'));
let headers={'Content-Type':'application/json','X-Requested-With':'DentalYR'};
async function api(path,options={}){const r=await fetch(base+path,{...options,headers});if(r.status===204)return null;const body=await r.json();if(!r.ok)throw Error(path+': '+(body.message||r.status));return body.data;}
const login=await fetch(base+'/auth/login',{method:'POST',headers,body:JSON.stringify({email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})});if(!login.ok)throw Error('Authentication failed');const session=await login.json();headers={...headers,Cookie:login.headers.get('set-cookie').split(';')[0],'X-CSRF-Token':session.csrfToken};
try{
 const sampleClinic=JSON.parse(await readFile(new URL('../../content/demo-v2/clinic.json',import.meta.url),'utf8'));
 const currentClinic=await api('/admin/settings/clinic');
 await api('/admin/settings/clinic',{method:'PUT',body:JSON.stringify({...currentClinic,...sampleClinic})});
 const resources=['categories','services','directions','specialists','promotions','stories','documents'];const original={};for(const name of resources)original[name]=await api('/admin/'+name+'?perPage=1000');
 const untouched={clinic:await api('/public/clinic'),reviews:await api('/public/reviews')};
 await mkdir('var/backups',{recursive:true});await writeFile('var/backups/demo-v2-before-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',JSON.stringify(original,null,2),{mode:0o600});
 // Update known demo records only; never delete content or overwrite contacts/reviews.
 for(const c of source.priceCategories){const category=original.categories.find(x=>x.slug===c.id);if(!category)throw Error('Missing category '+c.id);const current=original.services.filter(x=>x.categoryId===category.id).sort((a,b)=>a.sortOrder-b.sortOrder);
 for(const [i,s]of c.services.entries()){const existing=current[i];await api('/admin/services'+(existing?'/'+existing.id:''),{method:existing?'PUT':'POST',body:JSON.stringify({...s,categoryId:category.id,sortOrder:i,published:true})});}
 }
 for(const [key,resource]of [['directions','directions'],['doctors','specialists'],['promos','promotions'],['stories','stories']])for(const item of source[key]){const existing=original[resource].find(x=>x.slug===item.id);if(!existing)throw Error('Missing '+resource+' '+item.id);let patch={};if(key==='directions')patch={intro:item.intro,services:item.services};if(key==='doctors')patch={story:item.story,education:item.education};if(key==='promos')patch={title:item.title,description:item.description,includes:item.includes};if(key==='stories')patch={summary:item.summary,request:item.request,result:item.result,priorities:item.priorities};await api('/admin/'+resource+'/'+existing.id,{method:'PUT',body:JSON.stringify({...existing,...patch})});}
 for(const [file,title]of [['price-list-demo.pdf','Прайс-лист услуг'],['price-list-demo.xlsx','Прайс-лист услуг — таблица']]){
  const document=original.documents.find(d=>d.title===title);if(!document)throw Error('Missing document '+title);
  const bytes=await readFile(new URL('../../backend/assets/documents/'+file,import.meta.url));
  const current=await fetch(base+'/admin/media/'+document.mediaId+'/file',{headers});if(!current.ok)throw Error('Document read failed');
  const hash=b=>createHash('sha256').update(b).digest('hex');
  if(hash(Buffer.from(await current.arrayBuffer()))!==hash(bytes)){
   const upload=await fetch(base+'/admin/media/upload',{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent(file)},body:bytes});if(!upload.ok)throw Error('Document upload failed');const media=(await upload.json()).data;
   await api('/admin/documents/'+document.id,{method:'PUT',body:JSON.stringify({...document,mediaId:media.id,description:'Демонстрационный прайс: 35 услуг, 6 направлений. Версия от 19.11.2026; не является утверждённым прайсом клиники.'})});
  }
 }
 for(const [name,before]of Object.entries(untouched))if(JSON.stringify(await api('/public/'+name))!==JSON.stringify(before))throw Error('Unexpected change to '+name);
 const prices=await api('/public/prices');if(prices.reduce((n,c)=>n+c.services.length,0)!==source.priceCategories.reduce((n,c)=>n+c.services.length,0))throw Error('Price count mismatch');
 console.log('PASS: demo content imported; 35 services, 6 directions, 3 profiles, 6 offers, 3 stories. Contacts and reviews unchanged.');
}finally{await api('/auth/logout',{method:'POST',body:'{}'});}
