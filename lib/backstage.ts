import { cookies } from 'next/headers';
import { createHmac } from 'node:crypto';
import { SignJWT,jwtVerify } from 'jose';
import { getAdminSession } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
const key=()=>new TextEncoder().encode(process.env.SESSION_SECRET||'');
export const lookup=(password:string)=>createHmac('sha256',key()).update(password).digest('hex');
export async function backstageAdmin(){
  const session=await getAdminSession();
  if(!session)return null;
  return prisma.adminUser.findFirst({where:{id:session.id,role:"ADMIN"},select:{id:true,email:true}});
}
export async function backstageSession(){
  const admin=await backstageAdmin();
  if(admin){
    // Slot zero is reserved for the authenticated administrator's chat identity.
    const slot=await prisma.backstageSlot.findUnique({where:{number:0}});
    if(slot?.enabled&&slot.nickname==="Организатор")return slot;
    return prisma.backstageSlot.upsert({where:{number:0},create:{number:0,nickname:"Организатор",enabled:true},update:{enabled:true,nickname:"Организатор"}});
  }
  const token=(await cookies()).get('fv-backstage')?.value;if(!token||!process.env.SESSION_SECRET)return null;try{const {payload}=await jwtVerify(token,key(),{audience:'backstage'});const number=Number(payload.sub);if(!Number.isInteger(number)||number<1||number>50)return null;const slot=await prisma.backstageSlot.findUnique({where:{number}});return slot?.enabled&&slot.version===payload.version?slot:null;}catch{return null;}}
export async function setBackstageSession(number:number,version:number){const token=await new SignJWT({version}).setProtectedHeader({alg:'HS256'}).setAudience('backstage').setSubject(String(number)).setExpirationTime('12h').sign(key());(await cookies()).set('fv-backstage',token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:43200});}
