import type {Metadata} from 'next';
import {getDocuments} from '@/lib/documents';
import {ListingPage} from '@/components/pages';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Документы'};
export default async function Page(){return <ListingPage section="documents" documents={await getDocuments()}/>}
