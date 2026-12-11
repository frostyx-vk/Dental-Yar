import { readFile,writeFile,access } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const envFile=fileURLToPath(new URL('../../.env',import.meta.url));
try{await access(envFile);console.log('.env already exists; preserved without changes.');process.exit(0)}catch{}
const dbPassword=randomBytes(24).toString('hex'),adminPassword=randomBytes(18).toString('base64url');
await writeFile(envFile,`POSTGRES_USER=dentalyr\nPOSTGRES_DB=dentalyr\nPOSTGRES_PASSWORD=${dbPassword}\nDATABASE_URL=postgresql://dentalyr:${dbPassword}@127.0.0.1:5434/dentalyr\nTEST_DATABASE_URL=postgresql://dentalyr:${dbPassword}@127.0.0.1:5434/dentalyr_test\nADMIN_EMAIL=admin@dentalyr.local\nADMIN_PASSWORD=${adminPassword}\nAPI_PORT=4000\nAPI_HOST=127.0.0.1\nAPI_INTERNAL_URL=http://127.0.0.1:4000\nCOOKIE_SECURE=false\nALLOWED_ORIGINS=http://localhost:3013,http://127.0.0.1:3013,http://localhost:3010,http://127.0.0.1:3010,http://localhost:3011,http://127.0.0.1:3011,http://localhost:3014,http://127.0.0.1:3014\n`,{mode:0o600});
console.log('.env created with random local credentials. Read ADMIN_EMAIL / ADMIN_PASSWORD in that local file; secrets were not printed.');
