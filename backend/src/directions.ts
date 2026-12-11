import {requireImages} from './media.js';
import { Router } from 'express';
import { Prisma,type Direction } from '@prisma/client';
import { z } from 'zod';
import { directionSchema,directionContentSchema,directionCode,type PublicDirection } from '@dentalyr/contracts';
import { db } from './db.js';
import { lockDirections,DirectionConflict } from './direction-links.js';
function publicRecord(d:Direction):PublicDirection{const {id,slug,sortOrder,published,...fields}=directionSchema.parse(d);return {id:slug,referenceId:id,...fields};}
export const publicDirections=Router();
publicDirections.get('/',async(_req,res)=>{const items=await db.direction.findMany({where:{published:true},orderBy:[{sortOrder:'asc'},{name:'asc'},{id:'asc'}]});res.json({data:items.map(publicRecord)})});
publicDirections.get('/:slug',async(req,res)=>{const slug=directionCode.parse(req.params.slug);const d=await db.direction.findUnique({where:{slug}});if(!d?.published){res.status(404).json({message:'Направление не найдено'});return;}res.json({data:publicRecord(d)})});
const query=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),perPage:z.coerce.number().int().min(1).max(1000).default(25),sort:z.enum(['name','sortOrder','id','slug','published']).default('sortOrder'),order:z.enum(['ASC','DESC']).default('ASC'),q:z.string().max(180).optional(),ids:z.string().max(100000).optional()});
export const adminDirections=Router();
adminDirections.get('/',async(req,res)=>{const opts=query.parse(req.query);const where:Prisma.DirectionWhereInput={...(opts.q?{name:{contains:opts.q,mode:'insensitive'}}:{}),...(opts.ids?{id:{in:opts.ids.split(',').map(id=>directionCode.parse(id))}}:{})};const [data,total]=await db.$transaction([db.direction.findMany({where,orderBy:[{[opts.sort]:opts.order==='ASC'?'asc':'desc'},{id:'asc'}],skip:(opts.page-1)*opts.perPage,take:opts.perPage}),db.direction.count({where})]);res.json({data,total})});
adminDirections.get('/:id',async(req,res)=>{const id=directionCode.parse(req.params.id);const data=await db.direction.findUnique({where:{id}});if(!data){res.status(404).json({message:'Направление не найдено'});return;}res.json({data})});
adminDirections.post('/',async(req,res)=>{const content=directionContentSchema.parse(req.body);const data=await db.$transaction(async tx=>{await requireImages(tx,[content.image]);return tx.direction.create({data:{...content,id:content.slug}})});res.status(201).json({data})});
adminDirections.put('/:id',async(req,res)=>{const id=directionCode.parse(req.params.id);if(req.body.id!==undefined&&req.body.id!==id)throw new z.ZodError([{code:'custom',path:['id'],message:'Внутренний код направления менять нельзя'}]);const input=directionSchema.parse({...req.body,id});const data=await db.$transaction(async tx=>{await lockDirections(tx);await requireImages(tx,[input.image]);return tx.direction.update({where:{id},data:input})});res.json({data})});
adminDirections.delete('/:id',async(req,res)=>{const id=directionCode.parse(req.params.id);const data=await db.$transaction(async tx=>{await lockDirections(tx);const [categories,promos,doctors,stories]=await Promise.all([tx.category.count({where:{directionSlug:id}}),tx.promotion.count({where:{directionId:id}}),tx.specialist.count({where:{directionIds:{has:id}}}),tx.story.count({where:{directionId:id}})]);if(categories||promos||doctors||stories)throw new DirectionConflict('Сначала перенесите связи с врачами, категориями прайса, акциями и историями. Направление можно скрыть без удаления');return tx.direction.delete({where:{id}})});res.json({data})});
