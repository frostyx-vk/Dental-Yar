import { z } from 'zod';
import type { Prisma } from '@prisma/client';
export class DirectionConflict extends Error {}
export async function lockDirections(tx:Prisma.TransactionClient){await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(712384934)`;}
export async function requireDirections(tx:Prisma.TransactionClient,ids:string[],field='directionIds'){
 const count=await tx.direction.count({where:{id:{in:ids}}});
 if(count!==new Set(ids).size)throw new z.ZodError([{code:'custom',path:[field],message:'Выберите существующее направление'}]);
}
