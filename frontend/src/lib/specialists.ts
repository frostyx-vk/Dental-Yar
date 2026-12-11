import 'server-only';
import { cache } from 'react';
import type { PublicSpecialist } from '@dentalyr/contracts';
const origin=()=>process.env.API_INTERNAL_URL||'http://127.0.0.1:4000';
export const getSpecialists=cache(async(directionId?:string):Promise<PublicSpecialist[]>=>{
 const query=directionId?'?directionId='+encodeURIComponent(directionId):'';
 const response=await fetch(origin()+'/api/public/specialists'+query,{cache:'no-store',signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('Specialists unavailable');
 return (await response.json()).data;
});
export const getSpecialist=cache(async(slug:string):Promise<PublicSpecialist|null>=>{
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)return null;
 const response=await fetch(origin()+'/api/public/specialists/'+slug,{cache:'no-store',signal:AbortSignal.timeout(5000)});
 if(response.status===404)return null;
 if(!response.ok)throw Error('Specialist unavailable');
 return (await response.json()).data;
});
