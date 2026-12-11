import type {Metadata} from 'next';
import {getClinic} from '@/lib/clinic';
import {ListingPage} from '@/components/pages';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Контакты'};
export default async function Page(){return <ListingPage section="contacts" clinic={await getClinic()}/>}
