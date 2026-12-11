import { spawn } from 'node:child_process';
const child=spawn('npm',['run','test:e2e'],{stdio:'inherit',env:{...process.env,E2E_DOCKER:'1'}});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??1));
