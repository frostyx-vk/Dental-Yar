'use client';
import {sitePath} from '@/lib/paths';
import Image from 'next/image';
export default function ErrorPage({reset}:{reset:()=>void}){return <section className="container not-found"><Image className="fallback-brand" src={sitePath('/brand/emblem.svg')} width={72} height={72} alt="Dental Yar" unoptimized/><h1>Не удалось открыть страницу.</h1><p>Попробуйте ещё раз.</p><button className="button" onClick={reset}>Повторить</button></section>}
