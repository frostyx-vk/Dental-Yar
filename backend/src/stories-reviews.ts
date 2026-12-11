import {requireImages} from './media.js';
import { Router } from 'express';
import { z } from 'zod';
import { Prisma,type Specialist,type Direction,type Story,type Review } from '@prisma/client';
import { storySchema,reviewSchema,directionCode,type PublicStory,type PublicReview } from '@dentalyr/contracts';
import { db } from './db.js';
import {lockDirections,requireDirections} from './direction-links.js';
export class ReviewLimit extends Error {}
export async function lockReviews(tx:Prisma.TransactionClient){await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384936)`;}
async function requireDoctor(tx:Prisma.TransactionClient,id:string|null){if(id&&!await tx.specialist.findUnique({where:{id},select:{id:true}}))throw new z.ZodError([{code:'custom',path:['doctorId'],message:'Выберите существующего врача'}]);}
const doctorRef=(d:Specialist|null)=>d?.published?(d.legacyKey||d.id):null;
function storyRecord(record:Story&{doctor:Specialist|null;direction:Direction|null}):PublicStory{const {slug,published,sortOrder,...fields}=storySchema.parse(record);return {...fields,id:slug,doctorId:doctorRef(record.doctor),directionId:record.direction?.published?record.direction.id:null};}
function reviewRecord(record:Review&{doctor:Specialist|null}):PublicReview{const {published,sortOrder,...fields}=reviewSchema.parse(record);return {...fields,id:record.id,doctorId:doctorRef(record.doctor)};}
export const publicStories=Router(),publicReviews=Router();
publicStories.get('/',async(_req,res)=>{const items=await db.story.findMany({where:{published:true},orderBy:[{sortOrder:'asc'},{id:'asc'}],include:{doctor:true,direction:true}});res.json({data:items.map(storyRecord)})});
publicStories.get('/:slug',async(req,res)=>{const slug=directionCode.parse(req.params.slug);const item=await db.story.findUnique({where:{slug},include:{doctor:true,direction:true}});if(!item?.published){res.status(404).json({message:'История не найдена'});return;}res.json({data:storyRecord(item)})});
publicReviews.get('/',async(_req,res)=>{const items=await db.review.findMany({where:{published:true},orderBy:[{sortOrder:'asc'},{id:'asc'}],take:10,include:{doctor:true}});res.json({data:items.map(reviewRecord)})});
const query=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),perPage:z.coerce.number().int().min(1).max(1000).default(25),sort:z.enum(['id','sortOrder','title','cardTitle','author','published']).default('sortOrder'),order:z.enum(['ASC','DESC']).default('ASC'),q:z.string().max(180).optional(),ids:z.string().max(40000).optional(),doctorId:z.uuid().optional(),directionId:directionCode.optional(),published:z.enum(['true','false']).optional()});
export const adminStories=Router(),adminReviews=Router();
for(const [resource,router] of [['stories',adminStories],['reviews',adminReviews]] as const){
 const stories=resource==='stories';
 router.get('/',async(req,res)=>{
  const o=query.parse(req.query),ids=o.ids?.split(',').map(id=>z.uuid().parse(id));
  const base={...(ids?{id:{in:ids}}:{}),...(o.doctorId?{doctorId:o.doctorId}:{}),...(o.published?{published:o.published==='true'}:{})};
  const order=o.order==='ASC'?'asc' as const:'desc' as const,skip=(o.page-1)*o.perPage;
  if(stories){const where:Prisma.StoryWhereInput={...base,...(o.directionId?{directionId:o.directionId}:{}),...(o.q?{OR:[{title:{contains:o.q,mode:'insensitive'}},{patient:{contains:o.q,mode:'insensitive'}}]}:{})};const sort=['id','sortOrder','title','cardTitle','published'].includes(o.sort)?o.sort:'sortOrder';const[data,total]=await db.$transaction([db.story.findMany({where,orderBy:[{[sort]:order},{id:'asc'}],skip,take:o.perPage}),db.story.count({where})]);res.json({data,total});}
  else{const where:Prisma.ReviewWhereInput={...base,...(o.q?{OR:[{author:{contains:o.q,mode:'insensitive'}},{text:{contains:o.q,mode:'insensitive'}}]}:{})};const sort=['id','sortOrder','author','published'].includes(o.sort)?o.sort:'sortOrder';const[data,total]=await db.$transaction([db.review.findMany({where,orderBy:[{[sort]:order},{id:'asc'}],skip,take:o.perPage}),db.review.count({where})]);res.json({data,total});}
 });
 router.get('/:id',async(req,res)=>{const id=z.uuid().parse(req.params.id);const data=stories?await db.story.findUnique({where:{id}}):await db.review.findUnique({where:{id}});if(!data){res.status(404).json({message:'Запись не найдена'});return;}res.json({data})});
 async function write(body:unknown,id?:string){
  if(stories){const input=storySchema.parse(body);return db.$transaction(async tx=>{await lockDirections(tx);await requireDirections(tx,input.directionId?[input.directionId]:[],'directionId');await requireImages(tx,[input.image,input.beforeImage,input.afterImage]);await requireDoctor(tx,input.doctorId);return id?tx.story.update({where:{id},data:input}):tx.story.create({data:input})})}
  const input=reviewSchema.parse(body);return db.$transaction(async tx=>{await lockReviews(tx);await requireDoctor(tx,input.doctorId);if(input.published){const count=await tx.review.count({where:{published:true,...(id?{id:{not:id}}:{})}});if(count>=10)throw new ReviewLimit('Можно опубликовать не более 10 отзывов. Сначала скройте один из опубликованных отзывов');}return id?tx.review.update({where:{id},data:input}):tx.review.create({data:input})});
 }
 router.post('/',async(req,res)=>{res.status(201).json({data:await write(req.body)})});
 router.put('/:id',async(req,res)=>{res.json({data:await write(req.body,z.uuid().parse(req.params.id))})});
 router.delete('/:id',async(req,res)=>{const id=z.uuid().parse(req.params.id);const data=stories?await db.story.delete({where:{id}}):await db.$transaction(async tx=>{await lockReviews(tx);return tx.review.delete({where:{id}})});res.json({data})});
}
