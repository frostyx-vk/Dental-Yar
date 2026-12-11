'use client';
import {sitePath} from '@/lib/paths';
import { useEffect,useState } from 'react';
import type { PromotionsResponse } from '@dentalyr/contracts';
export function usePromotions(initial:PromotionsResponse){
 const [data,setData]=useState(initial),[failed,setFailed]=useState(false);
 useEffect(()=>{
  let active=true;const controller=new AbortController();
  async function refresh(){try{const response=await fetch(sitePath('/api/public/promotions'),{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('Unavailable');const next=await response.json();if(active){setData(next);setFailed(false)}}catch(error){if(active&&!(error instanceof DOMException&&error.name==='AbortError'))setFailed(true)}}
  if(!initial.data.length)void refresh();
  const onFocus=()=>void refresh();
  const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh()},30000);
  window.addEventListener('focus',onFocus);
  return()=>{active=false;controller.abort();clearInterval(timer);window.removeEventListener('focus',onFocus)};
 },[initial]);
 return {data,failed};
}
