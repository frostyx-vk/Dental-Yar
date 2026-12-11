import 'server-only';
import { cache } from 'react';
import type { PublicPromotion,PromotionsResponse } from '@dentalyr/contracts';
const origin=()=>process.env.API_INTERNAL_URL||'http://127.0.0.1:4000';
export const getPromotions=cache(async():Promise<PromotionsResponse>=>{
  const response=await fetch(origin()+'/api/public/promotions',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw Error('Promotions unavailable');
  return response.json();
});
export const getPromotion=cache(async(slug:string):Promise<PublicPromotion|null>=>{
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)return null;
  const response=await fetch(origin()+'/api/public/promotions/'+slug,{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(response.status===404)return null;
  if(!response.ok)throw Error('Promotion unavailable');
  return (await response.json()).data;
});
