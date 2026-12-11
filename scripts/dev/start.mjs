import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
process.loadEnvFile('.env');
const build=spawn('npm',['run','build','-w','@dentalyr/contracts'],{stdio:'inherit'});
const code=await new Promise(resolve=>build.on('exit',resolve));if(code!==0)process.exit(1);
const children=['@dentalyr/api','@dentalyr/web','@dentalyr/admin'].map(w=>spawn('npm',['run','dev','-w',w],{stdio:'inherit',env:process.env}));
let ending=false;function stop(){if(ending)return;ending=true;children.forEach(c=>c.kill('SIGTERM'))}
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,stop);
children.forEach(c=>c.on('exit',code=>{if(!ending){process.exitCode=code||0;stop()}}));
