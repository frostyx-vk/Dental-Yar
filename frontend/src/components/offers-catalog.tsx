'use client';
import type { PromotionsResponse } from '@dentalyr/contracts';
import { usePromotions } from './use-promotions';
import { OfferCard } from './cards';
export function OffersCatalog({initial}:{initial:PromotionsResponse}){
 const {data,failed}=usePromotions(initial);
 return <>{failed&&<p className="info-note" role="status">Не удалось обновить предложения. Попробуйте позже.</p>}<div className="grid three">{data.data.map((p,i)=><OfferCard key={p.id} item={p} dark={i===0}/>)}</div>{!data.data.length&&<p>Новые предложения скоро появятся. Администратор поможет подобрать подходящее лечение.</p>}</>;
}
