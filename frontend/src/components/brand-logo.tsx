import {sitePath} from '@/lib/paths';
import Image from 'next/image';
export function BrandLogo({name,variant='modern'}:{name:string;variant?:'modern'|'classic'}){
 const branded=['dentalyar','денталяр'].includes(name.toLowerCase().replace(/[\s-]/g,''));
 return <span className={`site-brand-art site-brand-${variant}${branded?'':' site-brand-custom'}`}>
 <Image src={sitePath('/brand/'+(branded?variant:'emblem')+'.svg')} width={variant==='modern'?170:240} height={variant==='modern'?43:59} alt="" priority={variant==='modern'} unoptimized/>
 <strong className={branded?'sr-only':'site-brand-custom-name'}>{name}</strong>
 </span>;
}
