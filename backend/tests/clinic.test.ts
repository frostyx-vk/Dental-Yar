import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {config} from 'dotenv';
import request from 'supertest';
import {clinicSchema} from '@dentalyr/contracts';
config({path:new URL('../../.env',import.meta.url),quiet:true});
const url=process.env.TEST_DATABASE_URL;if(!url||!new URL(url).pathname.endsWith('_test'))throw Error('Dedicated test database required');process.env.DATABASE_URL=url;
const{app}=await import('../src/app.js');const{db}=await import('../src/db.js');const{hashPassword}=await import('../src/password.js');
const prefix='clinic-test-'+Date.now(),agent=request.agent(app);let csrf='',adminId='';let original:Awaited<ReturnType<typeof db.clinicSettings.findUniqueOrThrow>>;
const read=async()=>(await agent.get('/api/admin/settings/clinic')).body.data;
const put=(data:object)=>agent.put('/api/admin/settings/clinic').set('X-CSRF-Token',csrf).send(data);
before(async()=>{original=await db.clinicSettings.findUniqueOrThrow({where:{id:'clinic'}});const password='clinic-settings-test-password',a=await db.admin.create({data:{email:prefix+'@dentalyr.local',name:'Settings tests',passwordHash:await hashPassword(password)}});adminId=a.id;const r=await agent.post('/api/auth/login').set('X-Requested-With','DentalYR').send({email:a.email,password});csrf=r.body.csrfToken});
after(async()=>{await db.clinicSettings.update({where:{id:'clinic'},data:original});if(adminId)await db.admin.delete({where:{id:adminId}});await db.$disconnect()});
test('Clinic settings require authentication and CSRF and provide no create/delete routes',async()=>{
 assert.equal((await request(app).get('/api/admin/settings/clinic')).status,401);
 assert.equal((await request(app).put('/api/admin/settings/clinic').send({})).status,401);
 assert.equal((await agent.put('/api/admin/settings/clinic').send({})).status,403);
 assert.equal((await agent.post('/api/admin/settings').set('X-CSRF-Token',csrf).send({})).status,404);
 assert.equal((await agent.delete('/api/admin/settings/clinic').set('X-CSRF-Token',csrf).send({})).status,404);
});
test('Validation rejects incomplete contacts, unsafe URLs and non-email values without modifying data',async()=>{
 const current=await read();for(const patch of[{name:''},{phone:'not-a-phone'},{address:'a'},{hours:''},{email:'not-email'},{mapUrl:'javascript:alert(1)'},{telegramUrl:'http://t.me/clinic'},{vkUrl:'https://name:password@example.com'},{whatsappUrl:'data:text/html,bad'},{version:-1}])assert.equal((await put({...current,...patch})).status,422);
 assert.deepEqual(await read(),current);
});
test('All contacts persist and appear publicly without internal fields; phone links are derived by the server',async()=>{
 const current=await read();const values={...current,name:'Клиника проверки',tagline:'Забота о вашей улыбке',phone:'8 (999) 123-45-67',address:'г. Москва, адрес проверки 1',hours:'Пн–Пт 09:00–20:00',email:'contact@example.test',mapUrl:'https://yandex.ru/maps/',telegramUrl:'https://t.me/example',whatsappUrl:'https://wa.me/79991234567',vkUrl:'https://vk.com/example',phoneHref:'javascript:invalid'};
 const saved=await put(values);assert.equal(saved.status,200);assert.equal(saved.body.data.version,current.version+1);
 const response=await request(app).get('/api/public/clinic');assert.equal(response.status,200);assert.match(response.headers['cache-control'],/no-store/);const data=response.body.data;assert.deepEqual(clinicSchema.parse(data),clinicSchema.parse(values));assert.equal(data.phoneHref,'tel:+79991234567');assert(!('version'in data));assert(!('updatedAt'in data));assert(!('id'in data));
});
test('Concurrent settings edits cannot overwrite changes from another editor',async()=>{
 const current=await read();const r=await Promise.all([put({...current,name:'Первый редактор'}),put({...current,name:'Второй редактор'})]);assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);const winner=r.find(x=>x.status===200)!.body.data;assert.equal((await read()).name,winner.name);assert.equal((await read()).version,current.version+1);
});
test('Optional contacts can be removed and ten-digit phone produces a working dial link',async()=>{
 const current=await read();assert.equal((await put({...current,email:'',mapUrl:'',telegramUrl:'',whatsappUrl:'',vkUrl:'',phone:'999 123-45-67'})).status,200);
 const data=(await request(app).get('/api/public/clinic')).body.data;for(const field of ['email','mapUrl','telegramUrl','whatsappUrl','vkUrl'])assert.equal(data[field],'');assert.equal(data.phoneHref,'tel:+79991234567');
});
