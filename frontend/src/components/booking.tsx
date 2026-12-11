'use client';
import {sitePath,siteRoute} from '@/lib/paths';
import {useRef,useState} from 'react';
import {ArrowRight,CheckCircle2} from 'lucide-react';
import {bookingSchema} from '@dentalyr/contracts';
export function Booking(){
 const[errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[success,setSuccess]=useState(false),[failure,setFailure]=useState('');
 const pending=useRef(false),submission=useRef<{signature:string;id:string}|null>(null);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(pending.current||success)return;
  const form=e.currentTarget,data=new FormData(form);setFailure('');
  const result=bookingSchema.safeParse({name:data.get('name'),phone:data.get('phone'),comment:data.get('comment'),consent:data.get('consent')==='on',website:data.get('website')||'',sourcePath:siteRoute(window.location.pathname),requestId:submission.current?.id||crypto.randomUUID()});
  if(!result.success){setErrors(Object.fromEntries(result.error.issues.map(i=>[String(i.path[0]),i.message])));return;}
  setErrors({});const{requestId,...payload}=result.data,signature=JSON.stringify(payload);
  if(submission.current?.signature!==signature)submission.current={signature,id:crypto.randomUUID()};
  pending.current=true;setBusy(true);
  try{
   const response=await fetch(sitePath('/api/public/bookings'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:submission.current.id}),signal:AbortSignal.timeout(15000)});
   const body=await response.json();
   if(!response.ok){if(response.status===422&&body.errors)setErrors(body.errors);throw Error(body.message||'Не удалось отправить заявку. Попробуйте ещё раз');}
   if(response.status!==202)throw Error('Не удалось подтвердить отправку. Попробуйте ещё раз');
   setSuccess(true);form.reset();
  }catch(error){setFailure(error instanceof Error&&!(error instanceof TypeError)&&!['TimeoutError','AbortError'].includes(error.name)?error.message:'Не удалось подтвердить отправку. Проверьте соединение и попробуйте ещё раз');}
  finally{pending.current=false;setBusy(false);}
 }
 return <section className="booking dark" id="booking" aria-labelledby="booking-title"><div><span className="tag">ПЕРВЫЙ ШАГ К ВАШЕЙ УЛЫБКЕ</span><h2 id="booking-title">Давайте<br/>познакомимся.</h2><p>Оставьте контакты. Администратор поможет выбрать специалиста и удобное время.</p><p className="booking-demo">Это запрос на обратный звонок. Дату и время приёма нужно согласовать с администратором.</p></div><form className="glass" noValidate onSubmit={submit} aria-busy={busy}>
 <label htmlFor="booking-name">Ваше имя</label><input id="booking-name" name="name" autoComplete="given-name" maxLength={100} placeholder="Как к вам обращаться?" disabled={busy||success} aria-invalid={!!errors.name} aria-describedby={errors.name?'name-error':undefined}/>{errors.name&&<small className="field-error" id="name-error">{errors.name}</small>}
 <label htmlFor="booking-phone">Телефон</label><input id="booking-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="+7 (___) ___-__-__" disabled={busy||success} aria-invalid={!!errors.phone} aria-describedby={errors.phone?'phone-error':undefined}/>{errors.phone&&<small className="field-error" id="phone-error">{errors.phone}</small>}
 <label htmlFor="booking-comment">Комментарий</label><textarea id="booking-comment" name="comment" maxLength={1000} placeholder="Что вы хотите обсудить?" rows={2} disabled={busy||success}/>{errors.comment&&<small className="field-error">{errors.comment}</small>}
 <div hidden aria-hidden="true"><label htmlFor="booking-website">Сайт</label><input id="booking-website" name="website" tabIndex={-1} autoComplete="off"/></div>
 <label className="consent"><input type="checkbox" name="consent" disabled={busy||success} aria-describedby={errors.consent?'consent-error':undefined}/><span>Согласен на <a href={sitePath('/privacy')}>обработку персональных данных</a></span></label>{errors.consent&&<small className="field-error" id="consent-error">{errors.consent}</small>}
 <button className="button button-mint" type="submit" disabled={busy||success}>{busy?'Отправляем…':success?'Заявка принята':'Отправить заявку'}<ArrowRight size={20} aria-hidden="true"/></button>
 {failure&&<p className="field-error" role="alert">{failure}</p>}<div role="status" aria-live="polite">{success&&<p className="form-success"><CheckCircle2 size={18}/>Заявка принята. Дата и время приёма ещё не подтверждены.</p>}</div>
 </form></section>
}
