import {adminPath} from './paths';
import { HttpError, type AuthProvider, type DataProvider } from 'react-admin';
import type { Identity } from '@dentalyr/contracts';
let identity:Identity|null=null;
export async function api(path:string,options:RequestInit={}){
 const method=options.method||'GET';
 const response=await fetch(adminPath('/api'+path),{...options,credentials:'include',headers:{'Content-Type':'application/json','X-Requested-With':'DentalYR',...(identity?.csrfToken&&!['GET','HEAD'].includes(method)?{'X-CSRF-Token':identity.csrfToken}:{}),...options.headers}});
 if(response.status===204)return null;
 const result=await response.json();
 if(!response.ok)throw new HttpError(result.message||'Ошибка запроса',response.status,result);
 return result;
}
export const authProvider:AuthProvider={
 async login({username,password}){identity=await api('/auth/login',{method:'POST',body:JSON.stringify({email:username,password})})},
 async logout(){try{if(identity)await api('/auth/logout',{method:'POST',body:'{}'})}catch(error){if(!(error instanceof HttpError&&error.status===401))throw error}finally{identity=null}},
 async checkAuth(){try{identity=await api('/auth/me')}catch{identity=null;throw new Error('Войдите в админку')}},
 async checkError(error){if(error.status===401){identity=null;throw error}},
 async getIdentity(){if(!identity)identity=await api('/auth/me');return {id:identity!.id,fullName:identity!.fullName}},
 async canAccess(){return true},
};
const list=async(resource:string,params:{pagination?:{page:number;perPage:number};sort?:{field:string;order:string};filter?:Record<string,unknown>})=>{
 const q=new URLSearchParams({page:String(params.pagination?.page||1),perPage:String(params.pagination?.perPage||25),sort:params.sort?.field||'sortOrder',order:params.sort?.order||'ASC'});
 for(const [key,value]of Object.entries(params.filter||{}))if(value!==undefined&&value!==null&&value!=='')q.set(key,Array.isArray(value)?value.join(','):String(value));
 return api('/admin/'+resource+'?'+q);
};
export const dataProvider:DataProvider={
 getList:list,
 getOne:(resource,{id})=>api(`/admin/${resource}/${id}`),
 getMany:async(resource,{ids})=>{const result=await list(resource,{pagination:{page:1,perPage:1000},filter:{ids}});return {data:result.data}},
 getManyReference:(resource,params)=>list(resource,{...params,filter:{...params.filter,[params.target]:params.id}}),
 create:(resource,{data})=>api('/admin/'+resource,{method:'POST',body:JSON.stringify(data)}),
 update:(resource,{id,data})=>api(`/admin/${resource}/${id}`,{method:'PUT',body:JSON.stringify(data)}),
 delete:(resource,{id})=>api(`/admin/${resource}/${id}`,{method:'DELETE',body:'{}'}),
 async updateMany(resource,{ids,data}){await Promise.all(ids.map(id=>api(`/admin/${resource}/${id}`).then(({data:previous})=>api(`/admin/${resource}/${id}`,{method:'PUT',body:JSON.stringify({...previous,...data})}))));return {data:ids}},
 async deleteMany(resource,{ids}){for(const id of ids)await api(`/admin/${resource}/${id}`,{method:'DELETE',body:'{}'});return {data:ids}},
};
