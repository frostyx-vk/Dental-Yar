import { cp, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const web=path.join(root,'frontend'),standalone=path.join(web,'.next/standalone/frontend');
try{await access(path.join(standalone,'server.js'));}catch{console.error('Run npm run build before starting production.');process.exit(1)}
await cp(path.join(web,'public'),path.join(standalone,'public'),{recursive:true});
await cp(path.join(web,'.next/static'),path.join(standalone,'.next/static'),{recursive:true});
const args=process.argv.slice(2),portIndex=args.indexOf('--port');
const port=portIndex>=0?args[portIndex+1]:process.env.PORT||'3010';
const child=spawn(process.execPath,[path.join(standalone,'server.js')],{cwd:standalone,stdio:'inherit',env:{...process.env,PORT:port,HOSTNAME:'127.0.0.1'}});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??0));
