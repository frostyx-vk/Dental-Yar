import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {config} from 'dotenv';
import request from 'supertest';
config({path:new URL('../../.env',import.meta.url),quiet:true});
const url=process.env.TEST_DATABASE_URL;if(!url||!new URL(url).pathname.endsWith('_test'))throw Error('Dedicated test database required');process.env.DATABASE_URL=url;
const{app}=await import('../src/app.js');const{db}=await import('../src/db.js');const{hashPassword}=await import('../src/password.js');
const prefix='booking-test-'+Date.now(),phone='+7999'+String(Date.now()).slice(-7),agent=request.agent(app);let csrf='',adminId='',bookingId='';
const input={name:prefix,phone,comment:'Тестовая заявка на консультацию',sourcePath:'/directions/therapy',consent:true,requestId:randomUUID()};
const submit=(data:object)=>request(app).post('/api/public/bookings').set('Origin','http://127.0.0.1:3010').send(data);
const put=(data:object)=>agent.put('/api/admin/bookings/'+bookingId).set('X-CSRF-Token',csrf).send(data);
before(async()=>{const password='booking-tests-password-123',a=await db.admin.create({data:{email:prefix+'@dentalyr.local',name:'Booking tests',passwordHash:await hashPassword(password)}});adminId=a.id;const r=await agent.post('/api/auth/login').set('X-Requested-With','DentalYR').send({email:a.email,password});csrf=r.body.csrfToken});
after(async()=>{await db.booking.deleteMany({where:{name:prefix}});if(adminId)await db.admin.delete({where:{id:adminId}});await db.$disconnect()});
test('Public submissions validate all fields, consent, origin and content type',async()=>{
 for(const patch of[{name:'A'},{phone:'bad'},{consent:false},{comment:'x'.repeat(1001)},{sourcePath:'https://invalid.example'},{requestId:'bad'}])assert.equal((await submit({...input,...patch})).status,422);
 assert.equal((await request(app).post('/api/public/bookings').set('Origin','https://invalid.example').send(input)).status,403);
 assert.equal((await request(app).post('/api/public/bookings').type('form').send({name:'test'})).status,415);
 assert.equal((await submit({...input,website:'bot.example'})).status,202);assert.equal(await db.booking.count({where:{name:prefix}}),0);
});
test('A valid callback is stored with normalized phone, consent and immutable defaults, without leaking data',async()=>{
 const r=await submit({...input,phone:'8 ('+phone.slice(2,5)+') '+phone.slice(5),status:'closed',notes:'injected'});assert.equal(r.status,202);assert.deepEqual(r.body,{message:'Заявка принята'});
 const row=await db.booking.findUniqueOrThrow({where:{requestId:input.requestId}});bookingId=row.id;assert.equal(row.phone,phone);assert.equal(row.status,'new');assert.equal(row.notes,'');assert.equal(row.sourcePath,input.sourcePath);assert.equal(row.consentVersion,'2026-10-29');assert(row.consentAt instanceof Date);
});
test('Concurrent retries create exactly one record and key reuse with changed content is rejected',async()=>{
 const responses=await Promise.all([submit(input),submit(input)]);assert(responses.every(r=>r.status===202));assert.equal(await db.booking.count({where:{requestId:input.requestId}}),1);
 assert.equal((await submit({...input,comment:'Другое обращение'})).status,409);
 const otherId=randomUUID();assert((await Promise.all([submit({...input,requestId:otherId}),submit({...input,requestId:otherId})])).every(r=>r.status===202));assert.equal(await db.booking.count({where:{requestId:otherId}}),1);
});
test('Per-phone throttling persists and remains atomic across different submission keys',async()=>{
 const r=await Promise.all([submit({...input,requestId:randomUUID()}),submit({...input,requestId:randomUUID()})]);assert.deepEqual(r.map(x=>x.status).sort(),[202,429]);assert.equal(await db.booking.count({where:{phone}}),3);
 const denied=await submit({...input,requestId:randomUUID()});assert.equal(denied.status,429);assert.equal(denied.headers['retry-after'],'1800');assert.equal((await submit(input)).status,202);
});
test('Requests are private, and administrative status/notes require authentication and CSRF',async()=>{
 for(const path of ['/api/public/bookings','/api/public/bookings/'+bookingId])assert.equal((await request(app).get(path)).status,404);
 assert.equal((await request(app).get('/api/admin/bookings')).status,401);assert.equal((await request(app).put('/api/admin/bookings/'+bookingId).send({status:'closed',version:0})).status,401);
 assert.equal((await agent.put('/api/admin/bookings/'+bookingId).send({status:'closed',version:0})).status,403);
 const list=await agent.get('/api/admin/bookings?q='+prefix+'&status=new');assert.equal(list.status,200);assert.equal(list.body.total,3);assert(!('requestId' in list.body.data[0]));assert(!('payloadHash' in list.body.data[0]));
 assert.equal((await put({status:'unknown',notes:'',version:0})).status,422);
});
test('Concurrent editors cannot overwrite each other and contact details cannot be modified',async()=>{
 const results=await Promise.all([put({status:'in_progress',notes:'Перезвонить',version:0,name:'Подмена'}),put({status:'closed',notes:'Обработано',version:0})]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const row=(await agent.get('/api/admin/bookings/'+bookingId)).body.data;assert.equal(row.name,prefix);assert.equal(row.phone,phone);assert.equal(row.version,1);
 assert.equal((await put({status:'closed',notes:'Разговор завершён',version:1})).status,200);
 assert.equal((await agent.delete('/api/admin/bookings/'+bookingId).set('X-CSRF-Token',csrf).send({})).status,200);
 assert.equal((await agent.get('/api/admin/bookings/'+bookingId)).status,404);
});
