import type {Metadata} from 'next';
import {Header} from '@/components/header';
import {Footer} from '@/components/footer';
import {Booking} from '@/components/booking';
import {getClinic} from '@/lib/clinic';
export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{const clinic=await getClinic();return {title:{default:clinic.name,template:'%s · '+clinic.name},description:clinic.tagline}}
export default async function SiteLayout({children}:{children:React.ReactNode}){const clinic=await getClinic();return <><a href="#main" className="skip-link">Перейти к содержимому</a><Header clinic={clinic}/><main className="container" id="main">{children}<Booking/></main><Footer clinic={clinic}/></>}
