import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
config({path:fileURLToPath(new URL('../../.env',import.meta.url)),quiet:true});
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Run npm run setup:env.');
export const settings = {
  databaseUrl:process.env.DATABASE_URL,
  port:Number(process.env.API_PORT||4000),
  host:process.env.API_HOST||'127.0.0.1',
  secureCookie:process.env.COOKIE_SECURE==='true',
  allowedOrigins:(process.env.ALLOWED_ORIGINS||'http://localhost:3013,http://127.0.0.1:3013,http://localhost:3010,http://127.0.0.1:3010').split(','),
};
