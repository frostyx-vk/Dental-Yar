import { test,before,after } from 'node:test';
import assert from 'node:assert/strict';
import { config } from 'dotenv';
import request from 'supertest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
config({path:new URL('../../.env',import.meta.url),quiet:true});
const testUrl=process.env.TEST_DATABASE_URL;
if(!testUrl||!new URL(testUrl).pathname.endsWith('_test'))throw Error('A dedicated *_test database is required');
process.env.DATABASE_URL=testUrl;
const {app}=await import('../src/app.js');
const {db}=await import('../src/db.js');
const {hashPassword}=await import('../src/password.js');
const prefix='specialist-test-'+Date.now(),email=prefix+'@dentalyr.local',password='specialist-test-password-123';
const agent=request.agent(app);let csrf='',adminId='',id='',legacyId='';
const input={slug:prefix,name:'Тестовый Врач Сергеевич',specialty:'Стоматолог-терапевт',experienceYears:12,image:'doctor1',story:'Бережно отношусь к пациентам и объясняю каждый этап лечения.',directionIds:['therapy','hygiene'],focus:['Лечение кариеса'],education:['Тестовый университет, стоматология'],sortOrder:99,published:false};
before(async()=>{const admin=await db.admin.create({data:{email,name:'Specialist tests',passwordHash:await hashPassword(password)}});adminId=admin.id;const r=await agent.post('/api/auth/login').set('X-Requested-With','DentalYR').send({email,password});csrf=r.body.csrfToken});
after(async()=>{await db.specialist.deleteMany({where:{id:{in:[id,legacyId].filter(Boolean)}}});if(adminId)await db.admin.delete({where:{id:adminId}});await db.$disconnect()});
test('Specialist writes require a session and CSRF',async()=>{
 assert.equal((await request(app).post('/api/admin/specialists').send(input)).status,401);
 assert.equal((await agent.post('/api/admin/specialists').send(input)).status,403);
});
test('Specialist validation rejects invalid experience, directions and photo sources',async()=>{
 for(const change of [{experienceYears:-1},{experienceYears:12.5},{directionIds:['unrecognized']},{directionIds:['therapy','therapy']},{focus:[]},{image:'https://untrusted.invalid/photo'}]){
  assert.equal((await agent.post('/api/admin/specialists').set('X-CSRF-Token',csrf).send({...input,...change})).status,422);
 }
});
test('Draft is private, publication exposes profile and direction membership',async()=>{
 const r=await agent.post('/api/admin/specialists').set('X-CSRF-Token',csrf).send({...input,legacyKey:'anna'});assert.equal(r.status,201);id=r.body.data.id;assert.equal(r.body.data.legacyKey,null);
 assert.equal((await request(app).get('/api/public/specialists/'+prefix)).status,404);
 assert(!(await request(app).get('/api/public/specialists')).body.data.some((d:{id:string})=>d.id===prefix));
 assert.equal((await agent.put('/api/admin/specialists/'+id).set('X-CSRF-Token',csrf).send({...input,published:true})).status,200);
 const record=(await request(app).get('/api/public/specialists/'+prefix)).body.data;
 assert.equal(record.name,input.name);assert.equal(record.referenceId,id);assert.deepEqual(record.education,input.education);
 assert((await request(app).get('/api/public/specialists?directionId=hygiene')).body.data.some((d:{id:string})=>d.id===prefix));
 assert(!(await request(app).get('/api/public/specialists?directionId=implants')).body.data.some((d:{id:string})=>d.id===prefix));
});
test('Renaming preserves stable identity; legacy links cannot be reassigned through the API',async()=>{
 const newSlug=prefix+'-renamed';
 assert.equal((await agent.put('/api/admin/specialists/'+id).set('X-CSRF-Token',csrf).send({...input,slug:newSlug,published:true,directionIds:['implants']})).status,200);
 assert.equal((await request(app).get('/api/public/specialists/'+prefix)).status,404);
 assert.equal((await request(app).get('/api/public/specialists/'+newSlug)).body.data.referenceId,id);
 assert(!(await request(app).get('/api/public/specialists?directionId=therapy')).body.data.some((d:{id:string})=>d.id===newSlug));
 const legacy=await db.specialist.create({data:{...input,slug:prefix+'-legacy',legacyKey:prefix+'-reference',published:true}});legacyId=legacy.id;
 const updated=await agent.put('/api/admin/specialists/'+legacyId).set('X-CSRF-Token',csrf).send({...input,slug:prefix+'-legacy-renamed',published:true,legacyKey:'another-reference'});
 assert.equal(updated.body.data.legacyKey,prefix+'-reference');
 assert.equal((await request(app).get('/api/public/specialists/'+prefix+'-legacy-renamed')).body.data.referenceId,prefix+'-reference');
});
test('Hiding and deleting remove the profile from public responses',async()=>{
 assert.equal((await agent.put('/api/admin/specialists/'+id).set('X-CSRF-Token',csrf).send({...input,slug:prefix+'-renamed',published:false})).status,200);
 assert.equal((await request(app).get('/api/public/specialists/'+prefix+'-renamed')).status,404);
 assert.equal((await agent.delete('/api/admin/specialists/'+id).set('X-CSRF-Token',csrf).send({})).status,200);
 assert.equal((await agent.get('/api/admin/specialists/'+id)).status,404);
});
test('Repeated seed preserves edits and does not resurrect deliberately deleted specialists',async()=>{
 const changed={...input,slug:prefix+'-legacy-renamed',name:'Изменённый Врач Сергеевич',published:true};
 await agent.put('/api/admin/specialists/'+legacyId).set('X-CSRF-Token',csrf).send(changed);
 const seed=()=>spawnSync('npm',['run','db:seed'],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8',env:{...process.env,DATABASE_URL:testUrl,ADMIN_EMAIL:email,ADMIN_PASSWORD:password}});
 assert.equal(seed().status,0);
 assert.equal((await db.specialist.findUniqueOrThrow({where:{id:legacyId}})).name,changed.name);
 assert(await db.contentBootstrap.findUnique({where:{key:'specialists-v1'}}));
 // This suite is serialized and explicitly guards its dedicated *_test database.
 await db.specialist.deleteMany();
 assert.equal(seed().status,0);assert.equal(await db.specialist.count(),0);
});
