import { defineConfig, type Plugin } from 'vite';
import type {IncomingMessage,ServerResponse} from 'node:http';
import react from '@vitejs/plugin-react';
function redirectAdminPath(req:IncomingMessage,res:ServerResponse,next:()=>void){
 const match=req.url?.match(/^\/dental-admin(\?.*)?$/);
 if(!match){next();return}
 res.writeHead(308,{Location:'/dental-admin/'+(match[1]||'')});res.end();
}
const canonicalPath:Plugin={name:'canonical-admin-path',configureServer(server){server.middlewares.use(redirectAdminPath)},configurePreviewServer(server){server.middlewares.use(redirectAdminPath)}};
const proxy={
 '/dental-admin/api':{target:process.env.API_INTERNAL_URL||'http://127.0.0.1:4000',changeOrigin:false,rewrite:(path:string)=>path.replace(/^\/dental-admin/,''),cookiePathRewrite:{'/api':'/dental-admin/api'}},
 '^/dental(?:/|$)':{target:process.env.WEB_INTERNAL_URL||'http://127.0.0.1:3010',changeOrigin:false},
};
export default defineConfig({base:'/dental-admin/',plugins:[canonicalPath,react()],server:{strictPort:true,proxy},preview:{strictPort:true,proxy}});
