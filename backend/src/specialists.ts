import {requireImages} from './media.js';
import { lockDirections,requireDirections } from './direction-links.js';
import { Router } from 'express';
import { Prisma,type Specialist } from '@prisma/client';
import { z } from 'zod';
import { specialistSchema,directionCode,type PublicSpecialist } from '@dentalyr/contracts';
import { db } from './db.js';
const publicQuery=z.object({directionId:directionCode.optional()});
function publicRecord(record:Specialist,publishedCodes:Set<string>):PublicSpecialist{
 const {slug,sortOrder,published,...fields}=specialistSchema.parse(record);
 return {id:slug,referenceId:record.legacyKey||record.id,...fields,directionIds:fields.directionIds.filter(id=>publishedCodes.has(id))};
}
export const publicSpecialists=Router();
publicSpecialists.get('/',async(req,res)=>{
 const {directionId}=publicQuery.parse(req.query);
 const codes=new Set((await db.direction.findMany({where:{published:true},select:{id:true}})).map(d=>d.id));
 if(directionId&&!codes.has(directionId)){res.json({data:[]});return;}
 const items=await db.specialist.findMany({where:{published:true,...(directionId?{directionIds:{has:directionId}}:{})},orderBy:[{sortOrder:'asc'},{name:'asc'},{id:'asc'}]});
 res.json({data:items.map(d=>publicRecord(d,codes))});
});
publicSpecialists.get('/:slug',async(req,res)=>{
 const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).parse(req.params.slug);
 const item=await db.specialist.findUnique({where:{slug}});
 if(!item?.published){res.status(404).json({message:'Специалист не найден'});return;}
 const codes=new Set((await db.direction.findMany({where:{published:true},select:{id:true}})).map(d=>d.id));res.json({data:publicRecord(item,codes)});
});
const listQuery=z.object({
 page:z.coerce.number().int().min(1).max(100000).default(1),
 perPage:z.coerce.number().int().min(1).max(1000).default(25),
 sort:z.enum(['name','specialty','experienceYears','sortOrder','slug','id','published']).default('sortOrder'),
 order:z.enum(['ASC','DESC']).default('ASC'),q:z.string().max(180).optional(),
 ids:z.string().max(40000).optional(),published:z.enum(['true','false']).optional(),
 directionId:directionCode.optional(),
});
export const adminSpecialists=Router();
adminSpecialists.get('/',async(req,res)=>{
 const opts=listQuery.parse(req.query);
 const where:Prisma.SpecialistWhereInput={
  ...(opts.q?{OR:[{name:{contains:opts.q,mode:'insensitive'}},{specialty:{contains:opts.q,mode:'insensitive'}}]}:{}),
  ...(opts.ids?{id:{in:opts.ids.split(',').map(id=>z.uuid().parse(id))}}:{}),
  ...(opts.published?{published:opts.published==='true'}:{}),
  ...(opts.directionId?{directionIds:{has:opts.directionId}}:{}),
 };
 const [data,total]=await db.$transaction([
  db.specialist.findMany({where,orderBy:[{[opts.sort]:opts.order==='ASC'?'asc':'desc'},{id:'asc'}],skip:(opts.page-1)*opts.perPage,take:opts.perPage}),
  db.specialist.count({where}),
 ]);
 res.json({data,total});
});
adminSpecialists.get('/:id',async(req,res)=>{
 const id=z.uuid().parse(req.params.id),data=await db.specialist.findUnique({where:{id}});
 if(!data){res.status(404).json({message:'Специалист не найден'});return;}
 res.json({data});
});
adminSpecialists.post('/',async(req,res)=>{
 const input=specialistSchema.parse(req.body);const data=await db.$transaction(async tx=>{await lockDirections(tx);await requireDirections(tx,input.directionIds);await requireImages(tx,[input.image]);return tx.specialist.create({data:input})});
 res.status(201).json({data});
});
adminSpecialists.put('/:id',async(req,res)=>{
 const id=z.uuid().parse(req.params.id),input=specialistSchema.parse(req.body);const data=await db.$transaction(async tx=>{await lockDirections(tx);await requireDirections(tx,input.directionIds);await requireImages(tx,[input.image]);return tx.specialist.update({where:{id},data:input})});
 res.json({data});
});
adminSpecialists.delete('/:id',async(req,res)=>{
 const id=z.uuid().parse(req.params.id),data=await db.specialist.delete({where:{id}});
 res.json({data});
});
