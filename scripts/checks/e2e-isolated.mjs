// Run browser scenarios against a disposable database; preserve local clinic content.
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
process.loadEnvFile('.env');
const database='dentalyr_demoqa_'+Date.now(),user=process.env.POSTGRES_USER||'dentalyr';
function run(cmd,args,env=process.env){const r=spawnSync(cmd,args,{env,stdio:'inherit'});if(r.status!==0)throw Error(cmd+' failed: '+r.status)}
const compose=['compose','--env-file','.env','-f','infrastructure/compose.db.yaml','exec','-T','db'];
run('docker',[...compose,'createdb','-U',user,database]);
const url=new URL(process.env.DATABASE_URL);url.pathname='/'+database;
const uploads=process.cwd()+'/var/demoqa-uploads';mkdirSync(uploads,{recursive:true});
const env={...process.env,DATABASE_URL:url.href,UPLOAD_DIR:uploads};
try{
 run('npm',['run','db:migrate'],env);run('npm',['run','db:seed'],env);
 run('npx',['playwright','test','site.spec.ts','admin.spec.ts','clinic.spec.ts','bookings.spec.ts','media-documents.spec.ts','base-paths.spec.ts'],env);
 // Restart the API between batches so the real login limiter stays enabled.
 run('npx',['playwright','test','directions.spec.ts','promotions.spec.ts','specialists.spec.ts','stories-reviews.spec.ts'],env);
}finally{run('docker',[...compose,'dropdb','-U',user,'--force',database])}
