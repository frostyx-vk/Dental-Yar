import type { Metadata } from 'next';
import { ListingPage } from '@/components/pages';
import { getPromotions } from '@/lib/promotions';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Все акции'};
export default async function Page(){return <ListingPage section="offers" offers={await getPromotions()}/>}
