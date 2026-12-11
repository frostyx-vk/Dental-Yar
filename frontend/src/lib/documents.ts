import 'server-only';
import type {PublicDocument} from '@dentalyr/contracts';
export async function getDocuments():Promise<PublicDocument[]>{const r=await fetch((process.env.API_INTERNAL_URL||'http://127.0.0.1:4000')+'/api/public/documents',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Documents unavailable');return(await r.json()).data;}
