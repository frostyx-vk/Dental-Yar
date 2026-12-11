import 'server-only';
import {cache} from 'react';
import type {PublicStory,PublicReview} from '@dentalyr/contracts';
const origin=()=>process.env.API_INTERNAL_URL||'http://127.0.0.1:4000';
async function read(path:string){const r=await fetch(origin()+'/api/public/'+path,{cache:'no-store',signal:AbortSignal.timeout(5000)});if(r.status===404)return null;if(!r.ok)throw Error('Content unavailable');return(await r.json()).data;}
export const getStories=cache(async():Promise<PublicStory[]>=>await read('stories'));
export const getReviews=cache(async():Promise<PublicReview[]>=>await read('reviews'));
export const getStory=cache(async(slug:string):Promise<PublicStory|null>=>{if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)return null;return read('stories/'+slug)});
