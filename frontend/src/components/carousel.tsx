'use client';
import Link from 'next/link';
import {asset} from '@/lib/content';
import { useEffect,useState } from 'react';
import { ArrowLeft,ArrowRight,Pause,Play } from 'lucide-react';
import type { PromotionsResponse } from '@dentalyr/contracts';
import { usePromotions } from './use-promotions';
export function Carousel({initial}:{initial:PromotionsResponse}){
 const {data}=usePromotions(initial);
 const offers=data.featuredIds.map(id=>data.data.find(p=>p.id===id)).filter(p=>p!==undefined);
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[reduced,setReduced]=useState(false);
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(q.matches);update();q.addEventListener('change',update);return()=>q.removeEventListener('change',update)},[]);
 useEffect(()=>{if(paused||hovered||focused||reduced||offers.length<2)return;const id=setInterval(()=>setIndex(i=>(i+1)%offers.length),6000);return()=>clearInterval(id)},[paused,hovered,focused,reduced,offers.length]);
 const current=offers.length?index%offers.length:0,a=offers[current];
 if(!a)return <section className="promo-carousel"><div className="promo-copy"><span className="tag">ЗАБОТА О ВАШЕЙ УЛЫБКЕ</span><h1>Начнём со знакомства.</h1><p>Подберём подходящее направление и ответим на ваши вопросы.</p><Link className="button button-mint" href="/directions">Направления лечения<ArrowRight size={20}/></Link></div></section>;
 const move=(n:number)=>setIndex(i=>(i+n+offers.length)%offers.length);
 return <section className="promo-carousel" aria-label="Акции клиники" aria-roledescription="карусель" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}} onKeyDown={e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}>
  <div className="promo-photo" style={{backgroundImage:`url(${asset(a.image)})`}}/>
  <div className="promo-copy" aria-live={paused?'polite':'off'}><span className="tag">{a.label}</span><h1>{a.title}</h1><p>{a.description}</p><Link className="button button-mint" href={'/offers/'+a.id}>{a.cta}<ArrowRight size={20}/></Link></div>
  <div className="promo-controls"><div className="promo-dots">{offers.map((offer,i)=><button key={offer.id} aria-label={`Акция ${i+1}: ${offer.label}`} aria-pressed={i===current} className={i===current?'selected':''} onClick={()=>setIndex(i)}/>)}</div><span className="slide-count">0{current+1} / 0{offers.length}</span><button className="round glass" aria-label="Предыдущая акция" onClick={()=>move(-1)}><ArrowLeft size={18}/></button><button className="round glass" aria-label="Следующая акция" onClick={()=>move(1)}><ArrowRight size={18}/></button><button className="round glass" aria-label={paused?'Продолжить слайдер':'Приостановить слайдер'} onClick={()=>setPaused(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button></div>
 </section>;
}
