import {storeUpload} from '../src/media.js';
import { readFile } from 'node:fs/promises';
import { db } from '../src/db.js';
import { lockPromotions } from '../src/promotions.js';
import { promotionSchema,specialistSchema } from '@dentalyr/contracts';
import { hashPassword } from '../src/password.js';
const email=process.env.ADMIN_EMAIL?.toLowerCase(),password=process.env.ADMIN_PASSWORD;
if(!email||!password||password.length<16)throw Error('ADMIN_EMAIL and ADMIN_PASSWORD (16+ chars) are required');
try{
 const existing=await db.admin.findUnique({where:{email}});
 if(!existing)await db.admin.create({data:{email,name:'Администратор Dental Yar',passwordHash:await hashPassword(password)}});
 // One-time initialization preserves intentional deletions as well as edits.
 await db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384935)`;
  if(await tx.contentBootstrap.findUnique({where:{key:'prices-v1'}}))return;
  if(await tx.category.count()===0){
   const source=JSON.parse(await readFile(new URL('./seed-data.json',import.meta.url),'utf8'));
   for(const [i,c] of source.priceCategories.entries()){
    await tx.category.create({data:{slug:c.id,name:c.name,directionSlug:c.id,sortOrder:i,services:{create:c.services.map((s:{name:string;price:number;unit:string;prefix:string},j:number)=>({name:s.name,priceKopecks:Math.round(s.price*100),unit:s.unit,prefix:s.prefix,sortOrder:j}))}}});
   }
  }
  await tx.contentBootstrap.create({data:{key:'prices-v1'}});
 });
 await db.$transaction(async tx=>{
  await lockPromotions(tx);
  if(await tx.contentBootstrap.findUnique({where:{key:'promotions-v1'}}))return;
  if(await tx.promotion.count()!==0){await tx.contentBootstrap.create({data:{key:'promotions-v1'}});return;}
  const source=JSON.parse(await readFile(new URL('./seed-data.json',import.meta.url),'utf8'));
  const featuredIds:string[]=[];
  for(const [i,p] of source.promos.entries()){
   const image=p.id==='hygiene-care'?'microscope':p.id==='family'?'about':'hero';
   const item=await tx.promotion.create({data:promotionSchema.parse({...p,slug:p.id,image,sortOrder:i,published:p.status==='published'})});
   if(p.featured)featuredIds.push(item.id);
  }
  if(featuredIds.length!==3)throw Error('Promotion seed must contain exactly three featured offers');
  await tx.promotionSlide.createMany({data:featuredIds.map((promotionId,i)=>({slot:i+1,promotionId}))});
  await tx.contentBootstrap.create({data:{key:'promotions-v1'}});
 });
 await db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384933)`;
  if(await tx.contentBootstrap.findUnique({where:{key:'specialists-v1'}}))return;
  if(await tx.specialist.count()!==0){await tx.contentBootstrap.create({data:{key:'specialists-v1'}});return;}
  const source=JSON.parse(await readFile(new URL('./seed-data.json',import.meta.url),'utf8'));
  for(const [i,d] of source.doctors.entries()){
   await tx.specialist.create({data:{...specialistSchema.parse({...d,slug:d.id,sortOrder:i,published:true,education:d.education||[]}),legacyKey:d.id}});
  }
  await tx.contentBootstrap.create({data:{key:'specialists-v1'}});
 });
 await db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384938)`;
  if(await tx.contentBootstrap.findUnique({where:{key:'documents-v1'}}))return;
  if(await tx.document.count()===0){
   const source=JSON.parse(await readFile(new URL('./seed-data.json',import.meta.url),'utf8'));
   for(const [i,d] of source.documents.entries()){
    const file=await readFile(new URL('../assets/documents/'+d.file,import.meta.url));
    const media=await storeUpload(file,d.file,tx);
    await tx.document.create({data:{title:d.title,description:d.description,mediaId:media.id,sortOrder:i,published:true}});
   }
  }
  await tx.contentBootstrap.create({data:{key:'documents-v1'}});
 },{timeout:30000});
 console.log('Initial admin ensured; price seed completed without overwriting existing content.');
}finally{await db.$disconnect()}
