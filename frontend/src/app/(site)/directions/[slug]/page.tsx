import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDirection } from '@/lib/directions';
import { getSpecialists } from '@/lib/specialists';
import { getPromotions } from '@/lib/promotions';
import { DirectionDetail } from '@/components/pages';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getDirection(slug);if(!item)notFound();return {title:item.name,description:item.short}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await getDirection(slug);if(!item)notFound();const [doctors,promos]=await Promise.all([getSpecialists(item.referenceId),getPromotions()]);return <DirectionDetail item={item} doctors={doctors} offers={promos.data.filter(p=>p.directionId===item.referenceId)}/>}
