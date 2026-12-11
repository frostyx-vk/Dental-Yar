import { app } from './app.js';
import { db } from './db.js';
import { settings } from './config.js';
await db.$connect();
const server=app.listen(settings.port,settings.host,()=>console.log(`DentalYR API: http://${settings.host}:${settings.port}`));
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>server.close(()=>{void db.$disconnect().then(()=>process.exit(0))}));
