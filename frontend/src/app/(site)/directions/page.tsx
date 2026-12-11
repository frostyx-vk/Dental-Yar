import type { Metadata } from 'next';
import { getDirections } from '@/lib/directions';
import { ListingPage } from '@/components/pages';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Направления лечения'};
export default async function Page(){return <ListingPage section="directions" directions={await getDirections()}/>}
