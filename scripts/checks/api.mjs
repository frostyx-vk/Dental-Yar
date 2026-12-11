import { spawnSync } from 'node:child_process';
process.loadEnvFile('.env');
if(!process.env.TEST_DATABASE_URL||!new URL(process.env.TEST_DATABASE_URL).pathname.endsWith('_test'))throw Error('TEST_DATABASE_URL must name a dedicated *_test database');
const result=spawnSync('npm',['run','db:migrate','-w','@dentalyr/api'],{stdio:'inherit',env:{...process.env,DATABASE_URL:process.env.TEST_DATABASE_URL}});
if(result.status!==0)process.exit(result.status||1);
const tests=spawnSync('npm',['run','test','-w','@dentalyr/api'],{stdio:'inherit',env:process.env});process.exit(tests.status||0);
