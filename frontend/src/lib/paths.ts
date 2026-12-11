/** Public URL prefix; Next.js applies this automatically to Link/router navigation. */
export const siteBasePath='/dental';
/** Native URLs (fetch, images, downloads) need the prefix explicitly. */
export const sitePath=(path:string)=>path.startsWith('/')&&!path.startsWith('//')&&!path.startsWith(siteBasePath+'/')&&path!==siteBasePath?siteBasePath+path:path;
/** Store route paths without the deployment prefix in bookings. */
export const siteRoute=(pathname:string)=>pathname===siteBasePath?'/':pathname.startsWith(siteBasePath+'/')?pathname.slice(siteBasePath.length):pathname;
