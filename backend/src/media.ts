import express,{Router} from 'express';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateRawSync} from 'node:zlib';
import sharp from 'sharp';
import {z} from 'zod';
import type {Prisma} from '@prisma/client';
import {db} from './db.js';
export class MediaError extends Error {constructor(message:string,public status=422){super(message)}}
export const uploadDir=resolve(process.env.UPLOAD_DIR||fileURLToPath(new URL(process.env.DATABASE_URL&&new URL(process.env.DATABASE_URL).pathname.endsWith('_test')?'../../var/test-uploads':'../../var/uploads',import.meta.url)));
export const lockMedia=async(tx:Prisma.TransactionClient)=>{await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384937)`;};
export async function requireImages(tx:Prisma.TransactionClient,keys:string[]){await lockMedia(tx);const ids=[...new Set(keys.filter(k=>k.startsWith('media:')).map(k=>k.slice(6)))];if(ids.length!==await tx.media.count({where:{id:{in:ids},kind:'image'}}))throw new z.ZodError([{code:'custom',path:['image'],message:'Выберите существующее изображение из медиатеки'}]);}
export async function requireDocument(tx:Prisma.TransactionClient,id:string){await lockMedia(tx);if(!await tx.media.findFirst({where:{id,kind:'document'}}))throw new z.ZodError([{code:'custom',path:['mediaId'],message:'Загрузите PDF или Excel и выберите его'}]);}
export async function imageUsage(tx:Prisma.TransactionClient,id:string,publishedOnly=false){const image='media:'+id,p=publishedOnly?{published:true}:{};const counts=await Promise.all([tx.specialist.count({where:{image,...p}}),tx.direction.count({where:{image,...p}}),tx.promotion.count({where:{image,...p}}),tx.story.count({where:{...p,OR:[{image},{beforeImage:image},{afterImage:image}]}})]);return counts.reduce((a,b)=>a+b,0)}
function excelArchive(buffer:Buffer){
 const eocd=buffer.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));if(eocd<0||eocd+22>buffer.length)throw Error();
 const count=buffer.readUInt16LE(eocd+10);if(count>5000||buffer.readUInt16LE(eocd+4)!==0)throw Error();let pos=buffer.readUInt32LE(eocd+16);const entries=new Map<string,{offset:number;size:number;method:number}>();
 for(let i=0;i<count;i++){if(pos+46>buffer.length||buffer.readUInt32LE(pos)!==0x02014b50)throw Error();const n=buffer.readUInt16LE(pos+28),extra=buffer.readUInt16LE(pos+30),comment=buffer.readUInt16LE(pos+32);const name=buffer.subarray(pos+46,pos+46+n).toString('utf8');if(/vbaProject|\.bin$/i.test(name)||entries.has(name)||buffer.readUInt16LE(pos+8)&1)throw Error();entries.set(name,{offset:buffer.readUInt32LE(pos+42),size:buffer.readUInt32LE(pos+20),method:buffer.readUInt16LE(pos+10)});pos+=46+n+extra+comment;}
 for(const[name,pattern]of [['[Content_Types].xml',/spreadsheetml/],['xl/workbook.xml',/<(?:\w+:)?workbook[\s>]/]] as const){const e=entries.get(name);if(!e||e.offset+30>buffer.length||buffer.readUInt32LE(e.offset)!==0x04034b50)throw Error();const start=e.offset+30+buffer.readUInt16LE(e.offset+26)+buffer.readUInt16LE(e.offset+28);if(start+e.size>buffer.length)throw Error();const raw=buffer.subarray(start,start+e.size);const xml=e.method===8?inflateRawSync(raw,{maxOutputLength:262144}):e.method===0?raw:Buffer.alloc(0);if(xml.length>262144||!pattern.test(xml.toString('utf8')))throw Error();}
}
export async function storeUpload(buffer:Buffer,name:string,tx:Prisma.TransactionClient=db){
 name=name.normalize('NFC').replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,180);
 if(!buffer.length)throw new MediaError('Файл пуст');
 if(buffer.length>10*1024*1024)throw new MediaError('Документ должен быть не больше 10 МБ',413);
 const ext=name.toLowerCase().split('.').pop();let kind='document',mime='',suffix='',width:number|null=null,height:number|null=null,data=buffer;
 if(['jpg','jpeg','png','webp'].includes(ext||'')){
  if(buffer.length>5*1024*1024)throw new MediaError('Изображение должно быть не больше 5 МБ',413);
  try{const image=sharp(buffer,{limitInputPixels:40000000,failOn:'warning'}),m=await image.metadata();if(!['jpeg','png','webp'].includes(m.format||'')||(m.pages||1)>1)throw Error();const result=await image.rotate().resize({width:2400,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer({resolveWithObject:true});data=result.data;width=result.info.width;height=result.info.height;}catch{throw new MediaError('Не удалось прочитать изображение. Используйте PNG, JPEG или WebP до 40 мегапикселей')}
  kind='image';mime='image/webp';suffix='webp';name=name.replace(/\.[^.]+$/,'.webp');
 }else if(ext==='pdf'&&buffer.subarray(0,5).toString()==='%PDF-'&&buffer.subarray(-2048).includes(Buffer.from('%%EOF'))){mime='application/pdf';suffix='pdf';}
 else if(ext==='xlsx'){try{excelArchive(buffer)}catch{throw new MediaError('Файл не является корректной книгой Excel XLSX без макросов')}mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';suffix='xlsx';}
 else if(ext==='xls'&&buffer.subarray(0,8).equals(Buffer.from([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]))&&buffer.length>=512){mime='application/vnd.ms-excel';suffix='xls';}
 else throw new MediaError('Допустимы PDF, Excel XLS/XLSX и изображения PNG/JPEG/WebP. Содержимое должно соответствовать формату');
 const id=randomUUID(),storageKey=id+'.'+suffix;await mkdir(uploadDir,{recursive:true});await writeFile(resolve(uploadDir,storageKey),data,{flag:'wx',mode:0o640});
 try{return await tx.media.create({data:{id,name,kind,mime,bytes:data.length,width,height,storageKey}})}catch(error){await unlink(resolve(uploadDir,storageKey)).catch(()=>{});throw error;}
}
const listQuery=z.object({page:z.coerce.number().int().min(1).default(1),perPage:z.coerce.number().int().min(1).max(1000).default(25),q:z.string().max(180).optional(),kind:z.enum(['image','document']).optional(),ids:z.string().max(40000).optional(),sort:z.enum(['id','name','bytes','createdAt','sortOrder']).default('createdAt'),order:z.enum(['ASC','DESC']).default('DESC')});
const record=({storageKey,...item}:{storageKey:string;[key:string]:unknown})=>item;
export const adminMedia=Router(),publicMedia=Router();
adminMedia.post('/upload',express.raw({type:'application/octet-stream',limit:'10mb'}),async(req,res)=>{let name:string;try{name=decodeURIComponent(req.get('X-File-Name')||'')}catch{throw new MediaError('Некорректное имя файла')}if(!name||!Buffer.isBuffer(req.body))throw new MediaError('Выберите файл');res.status(201).json({data:record(await storeUpload(req.body,name))})});
adminMedia.get('/',async(req,res)=>{const o=listQuery.parse(req.query);const where={...(o.q?{name:{contains:o.q,mode:'insensitive' as const}}:{}),...(o.kind?{kind:o.kind}:{}),...(o.ids?{id:{in:o.ids.split(',').map(id=>z.uuid().parse(id))}}:{})};const sort=o.sort==='sortOrder'?'createdAt':o.sort;const[data,total]=await db.$transaction([db.media.findMany({where,orderBy:[{[sort]:o.order==='ASC'?'asc':'desc'},{id:'asc'}],skip:(o.page-1)*o.perPage,take:o.perPage}),db.media.count({where})]);res.json({data:data.map(record),total})});
adminMedia.get('/:id',async(req,res)=>{const data=await db.media.findUnique({where:{id:z.uuid().parse(req.params.id)}});if(!data){res.status(404).json({message:'Файл не найден'});return;}res.json({data:record(data)})});
adminMedia.get('/:id/file',async(req,res)=>{const m=await db.media.findUnique({where:{id:z.uuid().parse(req.params.id)}});if(!m){res.status(404).end();return;}res.type(m.mime);if(m.kind==='document')res.attachment(m.name);res.sendFile(resolve(uploadDir,m.storageKey))});
adminMedia.delete('/:id',async(req,res)=>{const id=z.uuid().parse(req.params.id);const m=await db.$transaction(async tx=>{await lockMedia(tx);if(await imageUsage(tx,id)||await tx.document.count({where:{mediaId:id}}))throw new MediaError('Файл используется в материалах. Сначала замените или удалите связи',409);return tx.media.delete({where:{id}})});await unlink(resolve(uploadDir,m.storageKey)).catch(()=>{});res.json({data:record(m)})});
publicMedia.get('/:id',async(req,res)=>{const id=z.uuid().parse(req.params.id);const m=await db.media.findUnique({where:{id}});if(m?.kind!=='image'||!await imageUsage(db,id,true)){res.status(404).end();return;}res.type(m.mime);res.sendFile(resolve(uploadDir,m.storageKey))});
