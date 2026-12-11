import { spawnSync } from 'node:child_process';
process.loadEnvFile('.env');
const database=new URL(process.env.TEST_DATABASE_URL||'').pathname.slice(1);
if(!/^[a-z][a-z0-9_]*_test$/.test(database))throw Error('Only a separate *_test database is allowed');
const args=['compose','exec','-T','db'];const user=process.env.POSTGRES_USER||'dentalyr';
const existing=spawnSync('docker',[...args,'psql','-U',user,'-d','postgres','-tAc',`SELECT 1 FROM pg_database WHERE datname='${database}'`],{encoding:'utf8'});
if(existing.status!==0){console.error(existing.stderr);process.exit(1)}
if(existing.stdout.trim()==='1'){console.log('Dedicated test database already exists.');process.exit(0)}
const result=spawnSync('docker',[...args,'createdb','-U',user,database],{stdio:'inherit'});process.exit(result.status||0);
