import type { RequestHandler } from 'express';
import { createHash,randomBytes } from 'node:crypto';
import { db } from './db.js';
import { settings } from './config.js';
export const cookieName='dentalyr_session';
export const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
export const makeToken=()=>randomBytes(32).toString('hex');
export const cookieOptions={httpOnly:true,sameSite:'lax' as const,secure:settings.secureCookie,path:'/api'};
export const requireSession:RequestHandler=async(req,res,next)=>{
 const token=req.cookies?.[cookieName];
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)){res.status(401).json({message:'Войдите в админку'});return;}
 const session=await db.session.findUnique({where:{tokenHash:tokenHash(token)},include:{admin:true}});
 if(!session||session.expiresAt<=new Date()){res.status(401).json({message:'Сессия истекла. Войдите снова'});return;}
 res.locals.session=session;next();
};
export const requireWrite:RequestHandler=(req,res,next)=>{
 if(['GET','HEAD','OPTIONS'].includes(req.method)){next();return;}
 if(req.get('X-CSRF-Token')!==res.locals.session.csrfToken){res.status(403).json({message:'Недействительный защитный токен. Обновите страницу'});return;}
 next();
};
export const checkOrigin:RequestHandler=(req,res,next)=>{
 const origin=req.get('Origin');
 if(origin&&!settings.allowedOrigins.includes(origin)){res.status(403).json({message:'Недопустимый источник запроса'});return;}
 if(!['GET','HEAD','OPTIONS'].includes(req.method)&&!req.is('application/json')&&!(req.method==='POST'&&req.path==='/media/upload'&&req.is('application/octet-stream'))){res.status(415).json({message:'Требуется application/json'});return;}
 next();
};
