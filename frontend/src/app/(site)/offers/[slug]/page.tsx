import { getDirections } from '@/lib/directions';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPromotion,getPromotions } from '@/lib/promotions';
import { OfferDetail } from '@/components/pages';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getPromotion(slug);if(!item)notFound();return {title:item.title.replace(/\n/g,' '),description:item.description}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await getPromotion(slug);if(!item)notFound();const catalog=await getPromotions();const directions=await getDirections();return <OfferDetail item={item} related={catalog.data} direction={directions.find(d=>d.referenceId===item.directionId)||null}/>}
