import {publicClinic,adminClinic,ClinicConflict} from './clinic.js';
import {publicBookings,adminBookings,BookingError} from './bookings.js';
import {adminMedia,publicMedia,MediaError} from './media.js';
import {adminDocuments,publicDocuments} from './documents.js';
import {publicStories,publicReviews,adminStories,adminReviews,ReviewLimit} from './stories-reviews.js';
import { publicDirections,adminDirections } from './directions.js';
import { lockDirections,requireDirections,DirectionConflict } from './direction-links.js';
import { publicSpecialists,adminSpecialists } from './specialists.js';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Prisma } from '@prisma/client';
import { categorySchema, serviceSchema, loginSchema,directionCode } from '@dentalyr/contracts';
import { z } from 'zod';
import { publicPromotions,adminPromotions,adminSlider,PromotionConflict } from './promotions.js';
import { db } from './db.js';
import { hashPassword,verifyPassword } from './password.js';
import { settings } from './config.js';
import { cookieName,cookieOptions,makeToken,tokenHash,requireSession,requireWrite,checkOrigin } from './auth.js';

const uuid=z.uuid();
const listSchema=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),perPage:z.coerce.number().int().min(1).max(1000).default(25),sort:z.enum(['name','sortOrder','price','slug','id']).default('sortOrder'),order:z.enum(['ASC','DESC']).default('ASC'),q:z.string().max(180).optional(),categoryId:z.uuid().optional(),directionId:directionCode.optional(),directionSlug:directionCode.optional(),ids:z.string().max(40000).optional()});
function serviceRecord(s:{priceKopecks:number;[key:string]:unknown}){const {priceKopecks,...rest}=s;return {...rest,price:priceKopecks/100};}
const dummyHash=hashPassword('not-a-real-password-just-timing');
export const app=express();
app.disable('x-powered-by');
app.use(helmet());app.use(express.json({limit:'32kb'}));app.use(cookieParser());
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next()});
app.get('/api/health',async(_req,res)=>{await db.$queryRaw`SELECT 1`;res.json({status:'ok'})});
app.get('/api/public/prices',async(_req,res)=>{
 const categories=await db.category.findMany({where:{published:true},orderBy:[{sortOrder:'asc'},{name:'asc'}],include:{direction:true,services:{where:{published:true},orderBy:[{sortOrder:'asc'},{name:'asc'}]}}});
 res.json({data:categories.map(c=>({id:c.slug,name:c.name,directionSlug:c.direction?.published?c.direction.slug:null,services:c.services.map(s=>({id:s.id,name:s.name,price:s.priceKopecks/100,unit:s.unit,prefix:s.prefix}))}))});
});
app.use('/api/public/clinic',publicClinic);
app.use('/api/public/bookings',publicBookings);
app.use('/api/public/media',publicMedia);
app.use('/api/public/documents',publicDocuments);
app.use('/api/public/stories',publicStories);
app.use('/api/public/reviews',publicReviews);
app.use('/api/public/directions',publicDirections);
app.use('/api/public/promotions',publicPromotions);
app.use('/api/public/specialists',publicSpecialists);
app.use('/api/auth',checkOrigin);
app.post('/api/auth/login',rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:'draft-8',legacyHeaders:false,message:{message:'Слишком много попыток входа. Попробуйте позже'}}),async(req,res)=>{
 if(req.get('X-Requested-With')!=='DentalYR'){res.status(403).json({message:'Недопустимый запрос входа'});return;}
 const {email,password}=loginSchema.parse(req.body);
 const admin=await db.admin.findUnique({where:{email}});
 const valid=await verifyPassword(password,admin?.passwordHash||await dummyHash);
 if(!admin||!valid){res.status(401).json({message:'Неверный email или пароль'});return;}
 const token=makeToken(),csrfToken=makeToken();
 await db.session.deleteMany({where:{expiresAt:{lt:new Date()}}});
 const previous=req.cookies?.[cookieName];if(typeof previous==='string')await db.session.deleteMany({where:{tokenHash:tokenHash(previous)}});
 await db.session.create({data:{tokenHash:tokenHash(token),csrfToken,adminId:admin.id,expiresAt:new Date(Date.now()+7*86400000)}});
 res.cookie(cookieName,token,{...cookieOptions,maxAge:7*86400000});res.json({id:admin.id,email:admin.email,fullName:admin.name,csrfToken});
});
app.get('/api/auth/me',requireSession,(_req,res)=>{const {admin,csrfToken}=res.locals.session;res.json({id:admin.id,email:admin.email,fullName:admin.name,csrfToken})});
app.post('/api/auth/logout',requireSession,requireWrite,async(_req,res)=>{await db.session.delete({where:{id:res.locals.session.id}});res.clearCookie(cookieName,cookieOptions);res.status(204).end()});
app.use('/api/admin',checkOrigin,requireSession,requireWrite);
app.use('/api/admin/settings',adminClinic);
app.use('/api/admin/bookings',adminBookings);
app.use('/api/admin/media',adminMedia);
app.use('/api/admin/documents',adminDocuments);
app.use('/api/admin/stories',adminStories);
app.use('/api/admin/reviews',adminReviews);
app.use('/api/admin/directions',adminDirections);
app.use('/api/admin/promotions',adminPromotions);
app.use('/api/admin/specialists',adminSpecialists);
app.use('/api/admin/slider',adminSlider);
for(const resource of ['categories','services'] as const){
 const isCategory=resource==='categories';
 app.get('/api/admin/'+resource,async(req,res)=>{
  const opts=listSchema.parse(req.query);const order=opts.order==='ASC'?'asc':'desc';const skip=(opts.page-1)*opts.perPage;
  const ids=opts.ids?opts.ids.split(',').map(id=>uuid.parse(id)):undefined;
  const base={...(opts.q?{name:{contains:opts.q,mode:'insensitive' as const}}:{}),...(ids?{id:{in:ids}}:{})};
  if(isCategory){const where={...base,...((opts.directionSlug||opts.directionId)?{directionSlug:opts.directionSlug||opts.directionId}:{})};const sort=['name','sortOrder','slug','id'].includes(opts.sort)?opts.sort:'sortOrder';const [data,total]=await db.$transaction([db.category.findMany({where,orderBy:[{[sort]:order},{id:'asc'}],skip,take:opts.perPage}),db.category.count({where})]);res.json({data,total});}
  else{const sort=opts.sort==='price'?'priceKopecks':['name','sortOrder','id'].includes(opts.sort)?opts.sort:'sortOrder';const where={...base,...(opts.categoryId?{categoryId:opts.categoryId}:{}),...(opts.directionId?{category:{directionSlug:opts.directionId}}:{})};const [data,total]=await db.$transaction([db.service.findMany({where,orderBy:[{[sort]:order},{id:'asc'}],skip,take:opts.perPage}),db.service.count({where})]);res.json({data:data.map(serviceRecord),total});}
 });
 app.get('/api/admin/'+resource+'/:id',async(req,res)=>{const id=uuid.parse(req.params.id);const data=isCategory?await db.category.findUnique({where:{id}}):await db.service.findUnique({where:{id}});if(!data){res.status(404).json({message:'Запись не найдена'});return;}res.json({data:isCategory?data:serviceRecord(data as Parameters<typeof serviceRecord>[0])});});
 app.post('/api/admin/'+resource,async(req,res)=>{
  if(isCategory){const input=categorySchema.parse(req.body);const data=await db.$transaction(async tx=>{await lockDirections(tx);await requireDirections(tx,input.directionSlug?[input.directionSlug]:[],'directionSlug');return tx.category.create({data:input})});res.status(201).json({data});}
  else{const {price,...input}=serviceSchema.parse(req.body);const data=await db.service.create({data:{...input,priceKopecks:Math.round(price*100)}});res.status(201).json({data:serviceRecord(data)});}
 });
 app.put('/api/admin/'+resource+'/:id',async(req,res)=>{const id=uuid.parse(req.params.id);
  if(isCategory){const input=categorySchema.parse(req.body);const data=await db.$transaction(async tx=>{await lockDirections(tx);await requireDirections(tx,input.directionSlug?[input.directionSlug]:[],'directionSlug');return tx.category.update({where:{id},data:input})});res.json({data});}
  else{const {price,...input}=serviceSchema.parse(req.body);const data=await db.service.update({where:{id},data:{...input,priceKopecks:Math.round(price*100)}});res.json({data:serviceRecord(data)});}
 });
 app.delete('/api/admin/'+resource+'/:id',async(req,res)=>{const id=uuid.parse(req.params.id);const data=isCategory?await db.category.delete({where:{id}}):await db.service.delete({where:{id}});res.json({data:isCategory?data:serviceRecord(data as Parameters<typeof serviceRecord>[0])});});
}
app.use((_req,res)=>res.status(404).json({message:'Маршрут не найден'}));
app.use(((error:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{
 if(error instanceof ClinicConflict){res.status(409).json({message:error.message});return;}
 if(error instanceof BookingError){if(error.status===429)res.set('Retry-After','1800');res.status(error.status).json({message:error.message});return;}
 if(error instanceof MediaError){res.status(error.status).json({message:error.message});return;}
 if(error&&typeof error==='object'&&'type' in error&&error.type==='entity.too.large'){res.status(413).json({message:'Файл слишком большой: максимум 10 МБ'});return;}
 if(error instanceof ReviewLimit||error instanceof PromotionConflict||error instanceof DirectionConflict){res.status(409).json({message:error.message});return;}
 if(error instanceof z.ZodError){res.status(422).json({message:'Проверьте заполнение полей',errors:Object.fromEntries(error.issues.map(i=>[i.path.join('.'),i.message]))});return;}
 if(error instanceof Prisma.PrismaClientKnownRequestError){
  if(error.code==='P2002'){res.status(409).json({message:'Запись с таким уникальным кодом уже существует'});return;}
  if(error.code==='P2003'){res.status(409).json({message:'Запись связана с другими материалами либо больше не существует. Сначала перенесите связи'});return;}
  if(error.code==='P2025'){res.status(404).json({message:'Запись не найдена'});return;}
 }
 if(error instanceof SyntaxError){res.status(400).json({message:'Некорректный JSON'});return;}
 console.error('API request failed',error instanceof Error?error.name:'Unknown error');res.status(500).json({message:'Не удалось выполнить запрос. Попробуйте позже'});
}) as express.ErrorRequestHandler);
