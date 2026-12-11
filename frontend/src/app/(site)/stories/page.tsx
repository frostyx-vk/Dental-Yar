import {getStories} from '@/lib/stories-reviews';
import type { Metadata } from 'next';
import { getDirections } from '@/lib/directions';
import { ListingPage } from '@/components/pages';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Истории улыбок'};
export default async function Page(){return <ListingPage section="stories" directions={await getDirections()} stories={await getStories()}/>}
