import {sitePath} from './paths';
import source from '@/data/content.json';
export const content = source;
export type { PublicDirection as Direction } from '@dentalyr/contracts';
export type { PublicSpecialist as Doctor } from '@dentalyr/contracts';
export type { PublicPromotion as Offer } from '@dentalyr/contracts';
export type {PublicStory as Story} from '@dentalyr/contracts';
export const navigation = [
  { label: 'Направления', href: '/directions' },
  { label: 'Все акции', href: '/offers' },
  { label: 'Истории улыбок', href: '/stories' },
  { label: 'Специалисты', href: '/specialists' },
  { label: 'Price list', href: '/prices' },
  { label: 'Документы', href: '/documents' },
  { label: 'Контакты', href: '/contacts' },
];
export const money = (n: number) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
export const experienceLabel = (years:number) => `${years} ${years%10===1&&years%100!==11?'год':years%10>=2&&years%10<=4&&(years%100<12||years%100>14)?'года':'лет'} практики`;
export const asset = (name:string) => /^media:[0-9a-f-]{36}$/.test(name)?sitePath('/api/public/media/'+name.slice(6)):sitePath('/images/'+name+'.png');
export const routes = ['/',...navigation.map(n=>n.href)];
