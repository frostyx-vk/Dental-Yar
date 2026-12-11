import {Router} from 'express';
import {rateLimit} from 'express-rate-limit';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import type {Prisma} from '@prisma/client';
import {bookingSchema,bookingUpdateSchema,bookingStatuses} from '@dentalyr/contracts';
import {checkOrigin} from './auth.js';
import {db} from './db.js';
export class BookingError extends Error {constructor(message:string,public status:number){super(message)}}
export const publicBookings=Router(),adminBookings=Router();
const accepted={message:'Заявка принята'};
publicBookings.post('/',checkOrigin,rateLimit({windowMs:60000,limit:100,standardHeaders:'draft-8',legacyHeaders:false,message:{message:'Слишком много запросов. Попробуйте позже'}}),async(req,res)=>{
 const input=bookingSchema.parse(req.body);
 if(input.website){res.status(202).json(accepted);return;}
 const {requestId,website,consent,...fields}=input;
 const payloadHash=createHash('sha256').update(JSON.stringify(fields)).digest('hex');
 await db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384939)`;
  const existing=await tx.booking.findUnique({where:{requestId}});
  if(existing){if(existing.payloadHash!==payloadHash)throw new BookingError('Данные формы изменились. Обновите страницу и отправьте заявку заново',409);return;}
  const count=await tx.booking.count({where:{phone:input.phone,createdAt:{gte:new Date(Date.now()-30*60000)}}});
  if(count>=3)throw new BookingError('Для этого телефона уже отправлены заявки. Попробуйте через 30 минут',429);
  await tx.booking.create({data:{...fields,requestId,payloadHash,consentVersion:'2026-10-29'}});
 });
 res.status(202).json(accepted);
});
const query=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),perPage:z.coerce.number().int().min(1).max(1000).default(25),sort:z.enum(['id','createdAt','updatedAt','name','status','sortOrder']).default('createdAt'),order:z.enum(['ASC','DESC']).default('DESC'),status:z.enum(bookingStatuses).optional(),q:z.string().max(180).optional(),ids:z.string().max(40000).optional()});
// Private administrative DTO never exposes the submission key or fingerprint.
const record=({requestId,payloadHash,...data}:{requestId:string;payloadHash:string;[key:string]:unknown})=>data;
adminBookings.get('/',async(req,res)=>{const o=query.parse(req.query),sort=o.sort==='sortOrder'?'createdAt':o.sort;const where:Prisma.BookingWhereInput={...(o.status?{status:o.status}:{}),...(o.ids?{id:{in:o.ids.split(',').map(id=>z.uuid().parse(id))}}:{}),...(o.q?{OR:[{name:{contains:o.q,mode:'insensitive'}},{phone:{contains:o.q}}]}:{})};const[data,total]=await db.$transaction([db.booking.findMany({where,orderBy:[{[sort]:o.order==='ASC'?'asc':'desc'},{id:'asc'}],skip:(o.page-1)*o.perPage,take:o.perPage}),db.booking.count({where})]);res.json({data:data.map(record),total})});
adminBookings.get('/:id',async(req,res)=>{const data=await db.booking.findUnique({where:{id:z.uuid().parse(req.params.id)}});if(!data){res.status(404).json({message:'Заявка не найдена'});return;}res.json({data:record(data)})});
adminBookings.put('/:id',async(req,res)=>{const id=z.uuid().parse(req.params.id),input=bookingUpdateSchema.parse(req.body);const data=await db.$transaction(async tx=>{const r=await tx.booking.updateMany({where:{id,version:input.version},data:{status:input.status,notes:input.notes,version:{increment:1}}});if(!r.count){if(!await tx.booking.findUnique({where:{id},select:{id:true}}))throw new BookingError('Заявка не найдена',404);throw new BookingError('Заявку уже изменил другой администратор. Обновите страницу перед сохранением',409);}return tx.booking.findUniqueOrThrow({where:{id}})});res.json({data:record(data)})});
adminBookings.delete('/:id',async(req,res)=>{res.json({data:record(await db.booking.delete({where:{id:z.uuid().parse(req.params.id)}}))})});
