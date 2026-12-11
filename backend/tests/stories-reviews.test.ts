import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {config} from 'dotenv';
import request from 'supertest';
config({path:new URL('../../.env',import.meta.url),quiet:true});
const url=process.env.TEST_DATABASE_URL;if(!url||!new URL(url).pathname.endsWith('_test'))throw Error('Dedicated test database required');process.env.DATABASE_URL=url;
const {app}=await import('../src/app.js');const {db}=await import('../src/db.js');const {hashPassword}=await import('../src/password.js');
const prefix='story-test-'+Date.now(),agent=request.agent(app),password='stories-reviews-test-password';let csrf='',adminId='',storyId='',doctorId='';const reviewIds:string[]=[];
const story={slug:prefix,title:'История здоровой улыбки',cardTitle:'История пациента',patient:'Тестовый пациент',summary:'Бережное восстановление улыбки пациента',request:'Восстановить комфорт и здоровье улыбки',result:'Пациент получил понятный план лечения',priorities:['Комфорт'],image:'after',hasComparison:true,beforeImage:'before',afterImage:'after',directionId:'therapy',doctorId:null as string|null,published:false,sortOrder:0};
const review={author:'Пациент проверки',text:'Благодарю за внимание и подробные объяснения на приёме.',doctorId:null as string|null,published:false,sortOrder:0};
const post=(r:string,data:object)=>agent.post('/api/admin/'+r).set('X-CSRF-Token',csrf).send(data);
const put=(r:string,id:string,data:object)=>agent.put('/api/admin/'+r+'/'+id).set('X-CSRF-Token',csrf).send(data);
before(async()=>{const a=await db.admin.create({data:{email:prefix+'@dentalyr.local',name:'Story tests',passwordHash:await hashPassword(password)}});adminId=a.id;const r=await agent.post('/api/auth/login').set('X-Requested-With','DentalYR').send({email:a.email,password});csrf=r.body.csrfToken;const d=await db.specialist.create({data:{slug:prefix,name:'Тестовый Врач Сергеевич',specialty:'Стоматолог',experienceYears:10,image:'doctor1',story:'Бережно отношусь к пациентам на каждом этапе лечения.',directionIds:['therapy'],focus:['Лечение'],education:[],published:true}});doctorId=d.id;story.doctorId=doctorId;review.doctorId=doctorId});
after(async()=>{await db.review.deleteMany({where:{id:{in:reviewIds}}});if(storyId)await db.story.deleteMany({where:{id:storyId}});if(doctorId)await db.specialist.deleteMany({where:{id:doctorId}});if(adminId)await db.admin.delete({where:{id:adminId}});await db.$disconnect()});
test('Stories and reviews require authentication and CSRF and validate content and references',async()=>{
 for(const[r,input]of[['stories',story],['reviews',review]] as const){assert.equal((await request(app).post('/api/admin/'+r).send(input)).status,401);assert.equal((await agent.post('/api/admin/'+r).send(input)).status,403);assert.equal((await post(r,{...input,doctorId:'00000000-0000-4000-8000-000000000000'})).status,422)}
 for(const change of[{summary:'short'},{priorities:[]},{image:'https://external.invalid'},{directionId:'missing-direction'}])assert.equal((await post('stories',{...story,...change})).status,422);
 assert.equal((await post('reviews',{...review,text:'short'})).status,422);
});
test('Story draft, publication, stable doctor link, rename and edit are reflected publicly',async()=>{
 const r=await post('stories',story);assert.equal(r.status,201);storyId=r.body.data.id;
 assert.equal((await request(app).get('/api/public/stories/'+prefix)).status,404);
 assert.equal((await post('stories',story)).status,409);
 assert.equal((await put('stories',storyId,{...story,published:true})).status,200);
 assert.equal((await request(app).get('/api/public/stories/'+prefix)).body.data.doctorId,doctorId);
 await db.specialist.update({where:{id:doctorId},data:{slug:prefix+'-doctor-renamed'}});
 assert.equal((await request(app).get('/api/public/stories/'+prefix)).body.data.doctorId,doctorId);
 assert.equal((await put('stories',storyId,{...story,slug:prefix+'-new',published:true,result:'Обновлённый результат лечения пациента'})).status,200);
 assert.equal((await request(app).get('/api/public/stories/'+prefix)).status,404);
 assert.equal((await request(app).get('/api/public/stories/'+prefix+'-new')).body.data.result,'Обновлённый результат лечения пациента');
 assert.equal((await agent.get('/api/admin/stories?doctorId='+doctorId)).body.total,1);
});
test('Story references block direction deletion and hidden directions are removed from public attribution',async()=>{
 const original=(await agent.get('/api/admin/directions/therapy')).body.data;
 const code=prefix+'-direction';
 const r=await post('directions',{...original,slug:code,name:'Направление истории',published:true});assert.equal(r.status,201);
 try{
  assert.equal((await put('stories',storyId,{...story,slug:prefix+'-new',directionId:code,published:true})).status,200);
  assert.equal((await agent.delete('/api/admin/directions/'+code).set('X-CSRF-Token',csrf).send({})).status,409);
  assert.equal((await put('directions',code,{...r.body.data,published:false})).status,200);
  assert.equal((await request(app).get('/api/public/stories/'+prefix+'-new')).body.data.directionId,null);
 }finally{
  await put('stories',storyId,{...story,slug:prefix+'-new',published:true});
  await agent.delete('/api/admin/directions/'+code).set('X-CSRF-Token',csrf).send({});
 }
});
test('Draft reviews stay private; publication appears in the public list and physician filter',async()=>{
 const r=await post('reviews',review);assert.equal(r.status,201);reviewIds.push(r.body.data.id);
 assert(!(await request(app).get('/api/public/reviews')).body.data.some((x:{id:string})=>x.id===r.body.data.id));
 assert.equal((await put('reviews',r.body.data.id,{...review,published:true})).status,200);
 assert((await request(app).get('/api/public/reviews')).body.data.some((x:{id:string})=>x.id===r.body.data.id));
 assert.equal((await agent.get('/api/admin/reviews?doctorId='+doctorId)).body.total,1);
});
test('The ten-review limit remains atomic under concurrent publications and allows editing at the limit',async()=>{
 const n=await db.review.count({where:{published:true}});
 for(let i=n;i<9;i++){const r=await post('reviews',{...review,author:prefix+' filler '+i,published:true});assert.equal(r.status,201);reviewIds.push(r.body.data.id)}
 const drafts=[];for(let i=0;i<2;i++){const r=await post('reviews',{...review,author:prefix+' candidate '+i});assert.equal(r.status,201);reviewIds.push(r.body.data.id);drafts.push(r.body.data.id)}
 const responses=await Promise.all(drafts.map(id=>put('reviews',id,{...review,published:true})));
 assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);assert.equal(await db.review.count({where:{published:true}}),10);
 assert.equal((await request(app).get('/api/public/reviews')).body.data.length,10);
 const winner=drafts[responses.findIndex(r=>r.status===200)],loser=drafts[responses.findIndex(r=>r.status===409)];
 assert.equal((await put('reviews',winner,{...review,text:'Изменённый отзыв на верхней границе лимита.',published:true})).status,200);
 assert.equal((await post('reviews',{...review,published:true})).status,409);
 assert.equal((await put('reviews',winner,{...review,published:false})).status,200);
 assert.equal((await put('reviews',loser,{...review,published:true})).status,200);
});
test('Hiding and deleting a physician preserve story/review content without stale attribution',async()=>{
 await db.specialist.update({where:{id:doctorId},data:{published:false}});
 assert.equal((await request(app).get('/api/public/stories/'+prefix+'-new')).body.data.doctorId,null);
 assert.equal((await request(app).get('/api/public/reviews')).body.data.find((x:{id:string})=>x.id===reviewIds[0]).doctorId,null);
 await db.specialist.delete({where:{id:doctorId}});doctorId='';
 assert.equal((await db.story.findUniqueOrThrow({where:{id:storyId}})).doctorId,null);
 assert.equal((await db.review.findUniqueOrThrow({where:{id:reviewIds[0]}})).doctorId,null);
});
test('Hidden stories leave catalog and detail; story and review deletion is permanent',async()=>{
 assert.equal((await put('stories',storyId,{...story,doctorId:null,published:false})).status,200);
 assert.equal((await request(app).get('/api/public/stories/'+prefix)).status,404);
 assert(!(await request(app).get('/api/public/stories')).body.data.some((x:{id:string})=>x.id===prefix));
 assert.equal((await agent.delete('/api/admin/stories/'+storyId).set('X-CSRF-Token',csrf).send({})).status,200);
 assert.equal((await agent.delete('/api/admin/reviews/'+reviewIds[0]).set('X-CSRF-Token',csrf).send({})).status,200);
});
