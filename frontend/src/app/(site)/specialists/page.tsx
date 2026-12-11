import type { Metadata } from 'next';
import { getSpecialists } from '@/lib/specialists';
import { ListingPage } from '@/components/pages';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Специалисты'};
export default async function Page(){return <ListingPage section="specialists" specialists={await getSpecialists()}/>}
