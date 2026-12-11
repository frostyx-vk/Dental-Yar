import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { settings } from './config.js';
const adapter = new PrismaPg({connectionString:settings.databaseUrl,max:10,connectionTimeoutMillis:5000});
export const db = new PrismaClient({adapter});
