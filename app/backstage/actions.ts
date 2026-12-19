"use server";
import argon2 from 'argon2';
import { prisma } from '@/lib/prisma';
import { backstageSession,lookup,setBackstageSession } from '@/lib/backstage';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
const str=(f:FormData,k:string,max=500)=>String(f.get(k)||'').trim().slice(0,max);
export async function login(f:FormData){const password=str(f,'password',200);const nick=str(f,'nickname',40);const slot=await prisma.backstageSlot.findUnique({where:{lookupHash:lookup(password)}});if(!slot?.enabled||slot.number<1||slot.number>50||!slot.passwordHash||!await argon2.verify(slot.passwordHash,password))redirect('/backstage?error=1');if(!slot.nickname){if(!nick)redirect('/backstage?error=nickname');await prisma.backstageSlot.updateMany({where:{number:slot.number,nickname:null,version:slot.version},data:{nickname:nick}});}await setBackstageSession(slot.number,slot.version);redirect('/backstage');}
export async function logout(){(await cookies()).delete('fv-backstage');redirect('/backstage');}
export async function nickname(f:FormData){const s=await backstageSession();const n=str(f,'nickname',40);if(s&&s.number!==0&&n)await prisma.backstageSlot.update({where:{number:s.number},data:{nickname:n}});revalidatePath('/backstage');}
export async function progress(f:FormData){
 const s=await backstageSession();if(!s)return;
 const field=str(f,'field');
 if(!['music','dance','costume','character'].includes(field))return;
 const value=Number(f.get('value'));
 if(!Number.isInteger(value)||value<0||value>100)return;
 await prisma.backstageAct.updateMany({where:{id:str(f,'id'),archived:false},data:{[field]:value}});
 revalidatePath('/backstage');
}
export async function actDetails(f:FormData){
 const s=await backstageSession();if(!s)return;
 const field=str(f,'field');
 if(!['description','people'].includes(field))return;
 await prisma.backstageAct.updateMany({where:{id:str(f,'id'),archived:false},data:{[field]:str(f,'value',2000)}});
 revalidatePath('/backstage');
}
