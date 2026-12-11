import {getReviews} from '@/lib/stories-reviews';
import { getDirections } from '@/lib/directions';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSpecialist } from '@/lib/specialists';
import { DoctorDetail } from '@/components/pages';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const item=await getSpecialist(slug);if(!item)notFound();return {title:item.name,description:item.specialty+'. '+item.story.slice(0,150)}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=await getSpecialist(slug);if(!item)notFound();return <DoctorDetail item={item} directions={await getDirections()} reviews={await getReviews()}/>}
