import {requireImages} from './media.js';
import { lockDirections,requireDirections } from './direction-links.js';
import { Router } from 'express';
import { Prisma, type Promotion } from '@prisma/client';
import { z } from 'zod';
import { promotionSchema, sliderSchema,directionCode, type PublicPromotion } from '@dentalyr/contracts';
import { db } from './db.js';

export class PromotionConflict extends Error {}
// All writes affecting slider eligibility share this transaction-scoped lock.
export async function lockPromotions(tx:Prisma.TransactionClient){
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384932)`;
}
function publicRecord(p:Promotion):PublicPromotion {
  const value=promotionSchema.parse(p);
  const {slug,published,sortOrder,...rest}=value;
  return {id:slug,...rest};
}
const listingSchema=z.object({
  page:z.coerce.number().int().min(1).max(100000).default(1),
  perPage:z.coerce.number().int().min(1).max(1000).default(25),
  sort:z.enum(['title','slug','sortOrder','id','published']).default('sortOrder'),
  order:z.enum(['ASC','DESC']).default('ASC'),
  q:z.string().max(180).optional(),
  ids:z.string().max(40000).optional(),
  published:z.enum(['true','false']).optional(),directionId:directionCode.optional(),
});
export const publicPromotions=Router();
publicPromotions.get('/',async(_req,res)=>{
  const [items,slides]=await db.$transaction([
    db.promotion.findMany({where:{published:true},orderBy:[{sortOrder:'asc'},{id:'asc'}]}),
    db.promotionSlide.findMany({orderBy:{slot:'asc'},include:{promotion:true}}),
  ],{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  res.json({data:items.map(publicRecord),featuredIds:slides.filter(s=>s.promotion.published).map(s=>s.promotion.slug)});
});
publicPromotions.get('/:slug',async(req,res)=>{
  const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).parse(req.params.slug);
  const item=await db.promotion.findUnique({where:{slug}});
  if(!item?.published){res.status(404).json({message:'Акция не найдена'});return;}
  res.json({data:publicRecord(item)});
});
export const adminPromotions=Router();
adminPromotions.get('/',async(req,res)=>{
  const opts=listingSchema.parse(req.query);
  const where:Prisma.PromotionWhereInput={
    ...(opts.q?{OR:[{title:{contains:opts.q,mode:'insensitive'}},{label:{contains:opts.q,mode:'insensitive'}}]}:{}),
    ...(opts.ids?{id:{in:opts.ids.split(',').map(id=>z.uuid().parse(id))}}:{}),
    ...(opts.published?{published:opts.published==='true'}:{}),...(opts.directionId?{directionId:opts.directionId}:{}),
  };
  const [data,total]=await db.$transaction([
    db.promotion.findMany({where,orderBy:[{[opts.sort]:opts.order==='ASC'?'asc':'desc'},{id:'asc'}],skip:(opts.page-1)*opts.perPage,take:opts.perPage,include:{slide:true}}),
    db.promotion.count({where}),
  ]);
  res.json({data:data.map(({slide,...p})=>({...p,slideSlot:slide?.slot??null})),total});
});
adminPromotions.get('/:id',async(req,res)=>{
  const id=z.uuid().parse(req.params.id);
  const data=await db.promotion.findUnique({where:{id},include:{slide:true}});
  if(!data){res.status(404).json({message:'Акция не найдена'});return;}
  res.json({data:{...data,slideSlot:data.slide?.slot??null}});
});
adminPromotions.post('/',async(req,res)=>{
  const input=promotionSchema.parse(req.body);const data=await db.$transaction(async tx=>{await lockDirections(tx);await requireDirections(tx,[input.directionId],'directionId');await requireImages(tx,[input.image]);return tx.promotion.create({data:input})});
  res.status(201).json({data});
});
adminPromotions.put('/:id',async(req,res)=>{
  const id=z.uuid().parse(req.params.id),input=promotionSchema.parse(req.body);
  const data=await db.$transaction(async tx=>{
    await lockPromotions(tx);
    await lockDirections(tx);await requireDirections(tx,[input.directionId],'directionId');await requireImages(tx,[input.image]);
    if(!input.published&&await tx.promotionSlide.findUnique({where:{promotionId:id}}))throw new PromotionConflict('Сначала замените эту акцию в главном слайдере');
    return tx.promotion.update({where:{id},data:input});
  });
  res.json({data});
});
adminPromotions.delete('/:id',async(req,res)=>{
  const id=z.uuid().parse(req.params.id);
  const data=await db.$transaction(async tx=>{
    await lockPromotions(tx);
    if(await tx.promotionSlide.findUnique({where:{promotionId:id}}))throw new PromotionConflict('Сначала замените эту акцию в главном слайдере');
    return tx.promotion.delete({where:{id}});
  });
  res.json({data});
});
export const adminSlider=Router();
adminSlider.get('/home',async(_req,res)=>{
  const slides=await db.promotionSlide.findMany({orderBy:{slot:'asc'}});
  res.json({data:{id:'home',promotionIds:slides.map(s=>s.promotionId)}});
});
adminSlider.put('/home',async(req,res)=>{
  const {promotionIds}=sliderSchema.parse(req.body);
  await db.$transaction(async tx=>{
    await lockPromotions(tx);
    const count=await tx.promotion.count({where:{id:{in:promotionIds},published:true}});
    if(count!==3)throw new PromotionConflict('Для слайдера нужны три разные опубликованные акции');
    await tx.promotionSlide.deleteMany();
    await tx.promotionSlide.createMany({data:promotionIds.map((promotionId,i)=>({slot:i+1,promotionId}))});
  });
  res.json({data:{id:'home',promotionIds}});
});
