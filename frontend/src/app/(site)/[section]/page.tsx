import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ListingPage,titles } from '@/components/pages';
export const dynamicParams=false;
export function generateStaticParams(){return Object.keys(titles).filter(s=>!['offers','specialists','directions','stories','documents','contacts'].includes(s)).map(section=>({section}))}
export async function generateMetadata({params}:{params:Promise<{section:string}>}):Promise<Metadata>{const {section}=await params;return {title:titles[section]||'Страница не найдена'}}
export default async function Page({params}:{params:Promise<{section:string}>}){const {section}=await params;if(!titles[section])notFound();return <ListingPage section={section}/>}
