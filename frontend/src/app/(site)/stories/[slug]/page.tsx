import { getDirections } from '@/lib/directions';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {getStory,getStories} from '@/lib/stories-reviews';
import { getSpecialists } from '@/lib/specialists';
import { StoryDetail } from '@/components/pages';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getStory(slug);if(!item)notFound();return {title:item.cardTitle,description:item.summary}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await getStory(slug);if(!item)notFound();const doctors=await getSpecialists();const directions=await getDirections();return <StoryDetail item={item} doctor={doctors.find(d=>d.referenceId===item.doctorId)||null} directions={directions} stories={await getStories()}/>}
