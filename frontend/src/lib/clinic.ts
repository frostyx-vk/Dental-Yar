import 'server-only';
import {cache} from 'react';
import type {PublicClinic} from '@dentalyr/contracts';
export const getClinic=cache(async():Promise<PublicClinic>=>{const r=await fetch((process.env.API_INTERNAL_URL||'http://127.0.0.1:4000')+'/api/public/clinic',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Clinic settings unavailable');return(await r.json()).data;});
