import Link from 'next/link';
import {BrandLogo} from './brand-logo';
import type {PublicClinic} from '@dentalyr/contracts';
import {navigation} from '@/lib/content';
import {Button} from './ui';
import {ClinicLinks} from './clinic-links';
export function Footer({clinic}:{clinic:PublicClinic}){return <footer className="footer container"><div className="footer-grid"><div><Link href="/" className="footer-brand"><BrandLogo name={clinic.name} variant="classic"/></Link><p>{clinic.tagline}</p><p className="footer-phone"><a href={clinic.phoneHref}>{clinic.phone}</a></p><small>{clinic.hours}</small><ClinicLinks clinic={clinic}/></div><nav aria-label="Разделы сайта">{navigation.map(n=><Link key={n.href} href={n.href}>{n.label}</Link>)}</nav><div><p className="address">{clinic.address}</p><Button href="/contacts">Как нас найти</Button></div></div><div className="footer-bottom"><small>© {new Date().getFullYear()} · {clinic.name}</small><Link href="/privacy">Персональные данные</Link><small>Демонстрационная версия · данные клиники уточняются</small></div><p className="medical-note">Имеются противопоказания. Необходима консультация специалиста.</p></footer>}
