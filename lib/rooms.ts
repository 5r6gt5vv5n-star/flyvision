import { prisma } from "@/lib/prisma";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
const schema=z.object({name:z.string().min(1).max(120),members:z.array(z.number().int().min(1).max(50)).max(50),enabled:z.boolean()});
export type Room=z.infer<typeof schema>;
export const roomPrefix="private:backstage-room:";
export const roomKey=(id:string)=>roomPrefix+id;
export const roleKey=(slot:number)=>`private:backstage-role:${slot}`;
export const messagePrefix=(id:string)=>`private:backstage-room-message:${id}:`;
export async function getRooms(){const rows=await prisma.siteSetting.findMany({where:{key:{startsWith:roomPrefix}}});return Object.fromEntries(rows.flatMap(r=>{const x=schema.safeParse(r.value);return x.success?[[r.key.slice(roomPrefix.length),x.data] as const]:[];}));}
export async function getRoom(id:string,tx:Pick<Prisma.TransactionClient,"siteSetting">=prisma){const row=await tx.siteSetting.findUnique({where:{key:roomKey(id)}});return schema.safeParse(row?.value).data;}
export async function canAccessAct(id:string,slot:number,tx:Pick<Prisma.TransactionClient,"siteSetting">=prisma){if(slot===0)return true;const room=await getRoom(id,tx);return !room||(room.enabled&&room.members.includes(slot));}
export async function getRole(slot:number){const row=await prisma.siteSetting.findUnique({where:{key:roleKey(slot)}});return typeof row?.value==="string"?row.value:"";}
