import {sitePath} from '@/lib/paths';
import Image from 'next/image';
import Link from 'next/link';
export default function NotFound(){return <main className="not-found container"><Image className="fallback-brand" src={sitePath('/brand/emblem.svg')} width={72} height={72} alt="Dental Yar" unoptimized/><span className="eyebrow">404</span><h1>Кажется, вы свернули<br/>не туда.</h1><p>Такой страницы нет. Вернёмся к вашей улыбке?</p><Link className="button" href="/">На главную →</Link></main>}
