import {Router} from 'express';
import {resolve} from 'node:path';
import {z} from 'zod';
import {documentSchema} from '@dentalyr/contracts';
import {db} from './db.js';
import {requireDocument,uploadDir} from './media.js';
export const publicDocuments=Router(),adminDocuments=Router();
publicDocuments.get('/',async(_req,res)=>{const rows=await db.document.findMany({where:{published:true},include:{media:true},orderBy:[{sortOrder:'asc'},{id:'asc'}]});res.json({data:rows.map(d=>({id:d.id,title:d.title,description:d.description,format:d.media.mime==='application/pdf'?'PDF':'Excel',bytes:d.media.bytes,file:'/api/public/documents/'+d.id+'/download'}))})});
publicDocuments.get('/:id/download',async(req,res)=>{const d=await db.document.findUnique({where:{id:z.uuid().parse(req.params.id)},include:{media:true}});if(!d?.published){res.status(404).end();return;}res.type(d.media.mime).attachment(d.media.name).sendFile(resolve(uploadDir,d.media.storageKey))});
const query=z.object({page:z.coerce.number().int().min(1).default(1),perPage:z.coerce.number().int().min(1).max(1000).default(25),sort:z.enum(['id','title','sortOrder','published']).default('sortOrder'),order:z.enum(['ASC','DESC']).default('ASC'),q:z.string().max(180).optional(),ids:z.string().max(40000).optional()});
adminDocuments.get('/',async(req,res)=>{const o=query.parse(req.query);const where={...(o.q?{title:{contains:o.q,mode:'insensitive' as const}}:{}),...(o.ids?{id:{in:o.ids.split(',').map(id=>z.uuid().parse(id))}}:{})};const[data,total]=await db.$transaction([db.document.findMany({where,orderBy:[{[o.sort]:o.order==='ASC'?'asc':'desc'},{id:'asc'}],skip:(o.page-1)*o.perPage,take:o.perPage}),db.document.count({where})]);res.json({data,total})});
adminDocuments.get('/:id',async(req,res)=>{const data=await db.document.findUnique({where:{id:z.uuid().parse(req.params.id)}});if(!data){res.status(404).json({message:'Документ не найден'});return;}res.json({data})});
async function write(body:unknown,id?:string){const data=documentSchema.parse(body);return db.$transaction(async tx=>{await requireDocument(tx,data.mediaId);return id?tx.document.update({where:{id},data}):tx.document.create({data})})}
adminDocuments.post('/',async(req,res)=>{res.status(201).json({data:await write(req.body)})});
adminDocuments.put('/:id',async(req,res)=>{res.json({data:await write(req.body,z.uuid().parse(req.params.id))})});
adminDocuments.delete('/:id',async(req,res)=>{res.json({data:await db.document.delete({where:{id:z.uuid().parse(req.params.id)}})})});
