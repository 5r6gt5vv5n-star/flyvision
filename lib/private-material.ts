import "server-only";
import path from "node:path";
import { backstageSession } from "@/lib/backstage";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const materialsDir=()=>process.env.PRIVATE_MEDIA_DIR||path.join(process.cwd(),".flyvision-private");
export function materialPath(key:string){
  if(!/^[a-f0-9-]{36}$/.test(key))throw Error("Invalid storage key");
  return path.join(materialsDir(),key);
}
export async function materialAccess(){
  const member=await backstageSession();
  if(member)return member.number===0?{member:null,admin:true}:{member,admin:false};
  const session=await getAdminSession();
  if(!session)return null;
  const admin=await prisma.adminUser.findFirst({where:{id:session.id,role:"ADMIN"},select:{id:true}});
  return admin?{member:null,admin:true}:null;
}
