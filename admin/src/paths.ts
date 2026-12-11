export const adminBasePath=import.meta.env.BASE_URL.replace(/\/$/,'');
export const adminPath=(path:string)=>adminBasePath+path;
export const sitePath=(path:string)=>'/dental'+path;
