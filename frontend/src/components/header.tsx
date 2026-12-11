'use client';
import Link from 'next/link';
import {BrandLogo} from './brand-logo';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X, ArrowRight } from 'lucide-react';
import type {PublicClinic} from '@dentalyr/contracts';
import {siteRoute} from '@/lib/paths';
import { navigation } from '@/lib/content';
export function Logo({clinic}:{clinic:PublicClinic}){return <Link href="/" className="brand" aria-label="На главную"><span className="brand-lockup"><BrandLogo name={clinic.name}/><small>{clinic.tagline}</small></span></Link>}
export function Header({clinic}:{clinic:PublicClinic}){const path=siteRoute(usePathname());const [open,setOpen]=useState(false);useEffect(()=>{if(!open)return;function onKey(e:KeyboardEvent){if(e.key==='Escape')setOpen(false)}document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[open]);return <header className="header-wrap"><div className="header glass"><Logo clinic={clinic}/><nav id="main-menu" className={`main-nav ${open?'is-open':''}`} aria-label="Главная навигация">{navigation.map(n=><Link key={n.href} href={n.href} className={path.startsWith(n.href)?'active':''} aria-current={path.startsWith(n.href)?'page':undefined} onClick={()=>setOpen(false)}>{n.label}</Link>)}</nav><Link href="#booking" className="button header-booking">Записаться<ArrowRight size={20} aria-hidden="true"/></Link><button className="menu-toggle" aria-label={open?'Закрыть меню':'Открыть меню'} aria-expanded={open} aria-controls="main-menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div></header>}
