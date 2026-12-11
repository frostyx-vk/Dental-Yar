import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
const inter=localFont({src:'../../public/fonts/Inter.ttf',variable:'--font-inter',weight:'100 900',display:'swap'});
export const metadata: Metadata={title:{default:'Dental Yar — стоматологическая клиника',template:'%s · Dental Yar'},description:'Стоматология для всей семьи. Направления лечения, специалисты, истории улыбок, акции и прайс-лист.',robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ru" className={inter.variable}><body>{children}</body></html>}
