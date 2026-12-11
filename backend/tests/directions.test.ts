import { test,before,after } from 'node:test';
import assert from 'node:assert/strict';
import { config } from 'dotenv';
import request from 'supertest';
config({path:new URL('../../.env',import.meta.url),quiet:true});
const url=process.env.TEST_DATABASE_URL;
if(!url||!new URL(url).pathname.endsWith('_test'))throw Error('A dedicated *_test database is required');
process.env.DATABASE_URL=url;
const {app}=await import('../src/app.js');
const {db}=await import('../src/db.js');
const {hashPassword}=await import('../src/password.js');
const code='direction-test-'+Date.now(),agent=request.agent(app),password='direction-tests-password-123';
let csrf='',adminId='',categoryId='',doctorId='',promoId='';
const input={slug:code,name:'Тестовое направление',title:'Забота о здоровье улыбки',short:'Современное лечение зубов',intro:'Подробно объясняем план лечения и бережно заботимся о здоровье пациентов.',image:'chair',icon:'tooth',services:['Консультация'],sortOrder:100,published:false};
const post=(resource:string,data:object)=>agent.post('/api/admin/'+resource).set('X-CSRF-Token',csrf).send(data);
const put=(data:object)=>agent.put('/api/admin/directions/'+code).set('X-CSRF-Token',csrf).send(data);
const remove=()=>agent.delete('/api/admin/directions/'+code).set('X-CSRF-Token',csrf).send({});
before(async()=>{const a=await db.admin.create({data:{email:code+'@dentalyr.local',name:'Direction tests',passwordHash:await hashPassword(password)}});adminId=a.id;const r=await agent.post('/api/auth/login').set('X-Requested-With','DentalYR').send({email:a.email,password});csrf=r.body.csrfToken});
after(async()=>{await db.specialist.deleteMany({where:{id:doctorId||'00000000-0000-0000-0000-000000000000'}});await db.promotion.deleteMany({where:{id:promoId||'00000000-0000-0000-0000-000000000000'}});if(categoryId){await db.service.deleteMany({where:{categoryId}});await db.category.deleteMany({where:{id:categoryId}})}await db.direction.deleteMany({where:{id:code}});if(adminId)await db.admin.delete({where:{id:adminId}});await db.$disconnect()});
test('Direction writes enforce authentication, CSRF and content validation',async()=>{
 assert.equal((await request(app).post('/api/admin/directions').send(input)).status,401);
 assert.equal((await agent.post('/api/admin/directions').send(input)).status,403);
 for(const patch of [{slug:'BAD CODE'},{intro:'short'},{services:[]},{image:'remote-url'},{sortOrder:-1}])assert.equal((await post('directions',{...input,...patch})).status,422);
});
test('Directions support drafts, publication, duplicate protection and immutable identity',async()=>{
 assert.equal((await post('directions',input)).status,201);
 assert.equal((await request(app).get('/api/public/directions/'+code)).status,404);
 assert(!(await request(app).get('/api/public/directions')).body.data.some((d:{id:string})=>d.id===code));
 assert.equal((await post('directions',input)).status,409);
 assert.equal((await put({...input,id:'another-id'})).status,422);
 assert.equal((await put({...input,published:true})).status,200);
 assert.equal((await request(app).get('/api/public/directions/'+code)).body.data.referenceId,code);
});
test('Unknown links are rejected and linked lists include all related resources',async()=>{
 assert.equal((await post('categories',{slug:code,name:'Категория',directionSlug:'nonexistent-direction'})).status,422);
 const c=await post('categories',{slug:code,name:'Категория проверки',directionSlug:code,published:true});assert.equal(c.status,201);categoryId=c.body.data.id;
 assert.equal((await post('services',{name:'Услуга проверки',categoryId,price:1500,published:true})).status,201);
 const d=await post('specialists',{slug:code,name:'Тестовый Врач Сергеевич',specialty:'Стоматолог',experienceYears:10,image:'doctor1',story:input.intro,directionIds:[code],focus:['Лечение зубов'],published:true});assert.equal(d.status,201);doctorId=d.body.data.id;
 const p=await post('promotions',{slug:code,label:'Предложение',title:'Акция проверки',description:'Подробные условия акции',directionId:code,includes:['Консультация'],published:true});assert.equal(p.status,201);promoId=p.body.data.id;
 for(const [resource,filter] of [['categories','directionSlug'],['services','directionId'],['specialists','directionId'],['promotions','directionId']]){
  const r=await agent.get('/api/admin/'+resource+'?'+filter+'='+code);assert.equal(r.status,200);assert.equal(r.body.total,1);
 }
 assert.equal((await remove()).status,409);
});
test('Renaming updates public price links while preserving doctor and promotion relationships',async()=>{
 assert.equal((await put({...input,slug:code+'-new',published:true})).status,200);
 assert.equal((await request(app).get('/api/public/directions/'+code)).status,404);
 assert.equal((await request(app).get('/api/public/directions/'+code+'-new')).body.data.referenceId,code);
 const prices=(await request(app).get('/api/public/prices')).body.data;
 assert.equal(prices.find((c:{id:string})=>c.id===code).directionSlug,code+'-new');
 assert((await request(app).get('/api/public/specialists/'+code)).body.data.directionIds.includes(code));
 assert.equal((await request(app).get('/api/public/promotions/'+code)).body.data.directionId,code);
});
test('Hiding removes direction links without unpublishing independent content; deletion requires unlinking',async()=>{
 assert.equal((await put({...input,slug:code+'-new',published:false})).status,200);
 assert.equal((await request(app).get('/api/public/directions/'+code+'-new')).status,404);
 assert.equal((await request(app).get('/api/public/prices')).body.data.find((c:{id:string})=>c.id===code).directionSlug,null);
 assert.deepEqual((await request(app).get('/api/public/specialists/'+code)).body.data.directionIds,[]);
 assert.equal((await request(app).get('/api/public/promotions/'+code)).status,200);
 assert.equal((await remove()).status,409);
 await db.specialist.delete({where:{id:doctorId}});doctorId='';await db.promotion.delete({where:{id:promoId}});promoId='';
 await agent.put('/api/admin/categories/'+categoryId).set('X-CSRF-Token',csrf).send({name:'Категория проверки',slug:code,directionSlug:null,published:true});
 assert.equal((await remove()).status,200);
});
