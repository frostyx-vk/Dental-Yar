import type {PublicClinic} from '@dentalyr/contracts';

export function ClinicMap({clinic}:{clinic:PublicClinic}) {
 const address=clinic.address.replace(/^\d{6},\s*/,'').replace(/,\s*\d+\s*этаж.*$/i,'');
 const params=new URLSearchParams({text:address,z:'17',lang:'ru_RU'});
 const mapUrl=clinic.mapUrl;
 if(mapUrl){
  const configured=new URL(mapUrl);
  for(const key of ['ll','pt','z']){const value=configured.searchParams.get(key);if(value)params.set(key,value)}
  if(params.has('pt'))params.delete('text');
 }
 return <section className="clinic-map card" aria-label="Карта проезда">
  <iframe src={'https://yandex.ru/map-widget/v1/?'+params} title={'Как добраться в '+clinic.name+' — '+address} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
  <div className="clinic-map-caption"><div><h2>Как нас найти</h2><p>{clinic.address}</p></div>{mapUrl&&<a className="button" href={mapUrl} target="_blank" rel="noopener noreferrer">Открыть карту ↗</a>}</div>
 </section>;
}
