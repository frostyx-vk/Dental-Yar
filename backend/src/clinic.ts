import {Router} from 'express';
import {clinicSchema,clinicUpdateSchema,type PublicClinic} from '@dentalyr/contracts';
import {db} from './db.js';
export class ClinicConflict extends Error {}
export const publicClinic=Router(),adminClinic=Router();
publicClinic.get('/',async(_req,res)=>{const row=await db.clinicSettings.findUniqueOrThrow({where:{id:'clinic'}});const data=clinicSchema.parse(row);const digits=data.phone.replace(/\D/g,'');const phoneHref='tel:+'+(digits.length===10?'7'+digits:digits.startsWith('8')?'7'+digits.slice(1):digits);res.json({data:{...data,phoneHref} satisfies PublicClinic})});
adminClinic.get('/clinic',async(_req,res)=>{res.json({data:await db.clinicSettings.findUniqueOrThrow({where:{id:'clinic'}})})});
adminClinic.put('/clinic',async(req,res)=>{const{version,...data}=clinicUpdateSchema.parse(req.body);const row=await db.$transaction(async tx=>{const result=await tx.clinicSettings.updateMany({where:{id:'clinic',version},data:{...data,version:{increment:1}}});if(!result.count)throw new ClinicConflict('Настройки уже изменены другим администратором. Обновите страницу перед сохранением');return tx.clinicSettings.findUniqueOrThrow({where:{id:'clinic'}})});res.json({data:row})});
