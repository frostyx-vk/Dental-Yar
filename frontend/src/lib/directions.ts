import 'server-only';
import { cache } from 'react';
import type { PublicDirection } from '@dentalyr/contracts';
const origin=()=>process.env.API_INTERNAL_URL||'http://127.0.0.1:4000';
export const getDirections=cache(async():Promise<PublicDirection[]>=>{
 const response=await fetch(origin()+'/api/public/directions',{cache:'no-store',signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('Directions unavailable');return (await response.json()).data;
});
export const getDirection=cache(async(slug:string):Promise<PublicDirection|null>=>{
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)return null;
 const response=await fetch(origin()+'/api/public/directions/'+slug,{cache:'no-store',signal:AbortSignal.timeout(5000)});
 if(response.status===404)return null;if(!response.ok)throw Error('Direction unavailable');return (await response.json()).data;
});
