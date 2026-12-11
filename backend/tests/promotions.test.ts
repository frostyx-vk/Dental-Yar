import { test,before,after } from 'node:test';
import assert from 'node:assert/strict';
import { config } from 'dotenv';
import request from 'supertest';
config({path:new URL('../../.env',import.meta.url),quiet:true});
const url=process.env.TEST_DATABASE_URL;
if(!url||!new URL(url).pathname.endsWith('_test'))throw Error('A separate *_test database is required');
process.env.DATABASE_URL=url;
const {app}=await import('../src/app.js');
const {db}=await import('../src/db.js');
const {hashPassword}=await import('../src/password.js');
const {lockPromotions}=await import('../src/promotions.js');
const agent=request.agent(app),prefix='promotion-test-'+Date.now(),password='long-test-password-for-promos';
let csrf='',adminId='';let original:{slot:number;promotionId:string}[]=[];
const ids:string[]=[];
const input=(i:number,published=true)=>({slug:prefix+'-'+i,label:'ТЕСТ',title:'Проверка акции '+i,description:'Условия тестового предложения',cta:'Подробнее',directionId:'therapy',image:'hero',includes:['Консультация'],sortOrder:i,published});
before(async()=>{
 original=await db.promotionSlide.findMany();
 const admin=await db.admin.create({data:{email:prefix+'@dentalyr.local',name:'Promotion tests',passwordHash:await hashPassword(password)}});adminId=admin.id;
 const login=await agent.post('/api/auth/login').set('X-Requested-With','DentalYR').send({email:admin.email,password});csrf=login.body.csrfToken;
 for(let i=0;i<5;i++){const r=await agent.post('/api/admin/promotions').set('X-CSRF-Token',csrf).send(input(i,i!==4));assert.equal(r.status,201);ids.push(r.body.data.id);}
});
after(async()=>{
 await db.$transaction(async tx=>{await lockPromotions(tx);await tx.promotionSlide.deleteMany();if(original.length)await tx.promotionSlide.createMany({data:original});await tx.promotion.deleteMany({where:{id:{in:ids}}});});
 if(adminId)await db.admin.delete({where:{id:adminId}});await db.$disconnect();
});
test('Promotion writes require authentication and CSRF',async()=>{
 assert.equal((await request(app).post('/api/admin/promotions').send(input(6))).status,401);
 assert.equal((await agent.post('/api/admin/promotions').send(input(6))).status,403);
});
test('Drafts are absent from the catalog and detail; fields validate',async()=>{
 const r=await request(app).get('/api/public/promotions');
 assert(!r.body.data.some((p:{id:string})=>p.id===prefix+'-4'));
 assert.equal((await request(app).get('/api/public/promotions/'+prefix+'-4')).status,404);
 assert.equal((await request(app).get('/api/public/promotions/'+prefix+'-0')).status,200);
 assert.equal((await agent.post('/api/admin/promotions').set('X-CSRF-Token',csrf).send({...input(6),includes:[]})).status,422);
 assert.equal((await agent.post('/api/admin/promotions').set('X-CSRF-Token',csrf).send({...input(6),image:'https://untrusted.invalid/image'})).status,422);
});
test('The slider saves three distinct published records in order',async()=>{
 const save=(promotionIds:string[])=>agent.put('/api/admin/slider/home').set('X-CSRF-Token',csrf).send({promotionIds});
 assert.equal((await save(ids.slice(0,2))).status,422);
 assert.equal((await save(ids.slice(0,4))).status,422);
 assert.equal((await save([ids[0],ids[0],ids[1]])).status,422);
 assert.equal((await save([ids[0],ids[1],ids[4]])).status,409);
 assert.equal((await save([ids[2],ids[0],ids[1]])).status,200);
 assert.deepEqual((await request(app).get('/api/public/promotions')).body.featuredIds,[prefix+'-2',prefix+'-0',prefix+'-1']);
 assert.equal((await agent.put('/api/admin/promotions/'+ids[0]).set('X-CSRF-Token',csrf).send(input(0,false))).status,409);
 assert.equal((await agent.delete('/api/admin/promotions/'+ids[0]).set('X-CSRF-Token',csrf).send({})).status,409);
});
test('Concurrent selection and hiding cannot leave an unpublished slide',async()=>{
 const results=await Promise.all([
  agent.put('/api/admin/slider/home').set('X-CSRF-Token',csrf).send({promotionIds:[ids[0],ids[1],ids[3]]}),
  agent.put('/api/admin/promotions/'+ids[3]).set('X-CSRF-Token',csrf).send(input(3,false)),
 ]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const slides=await db.promotionSlide.findMany({include:{promotion:true}});
 assert.equal(slides.length,3);assert(slides.every(s=>s.promotion.published));
});
test('Replacement allows hiding and deleting the former slide; ordinary edits persist',async()=>{
 assert.equal((await agent.put('/api/admin/slider/home').set('X-CSRF-Token',csrf).send({promotionIds:[ids[0],ids[1],ids[2]]})).status,200);
 const next={...input(0),title:'Обновлённое предложение'};
 assert.equal((await agent.put('/api/admin/promotions/'+ids[0]).set('X-CSRF-Token',csrf).send(next)).status,200);
 assert.equal((await request(app).get('/api/public/promotions/'+prefix+'-0')).body.data.title,next.title);
 assert.equal((await agent.put('/api/admin/promotions/'+ids[3]).set('X-CSRF-Token',csrf).send(input(3,false))).status,200);
 assert.equal((await agent.delete('/api/admin/promotions/'+ids[3]).set('X-CSRF-Token',csrf).send({})).status,200);
});
