import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {getAdminSession} from "@/lib/admin-auth";
import {publishedNewsWhere} from "@/lib/site-content";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {getCloudFile,isCloudStorageKey} from "@/lib/object-storage";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const url="/api/media/"+id;
 const asset=await prisma.mediaAsset.findUnique({where:{id}}).catch(()=>null);
 if(!asset||!isCloudStorageKey(asset.storageKey)&&! /^[a-f0-9-]{36}$/.test(asset.storageKey))return new NextResponse(null,{status:404});
 const session=await getAdminSession();
 const admin=session&&await prisma.adminUser.findFirst({where:{id:session.id,role:"ADMIN"},select:{id:true}});
 if(!admin){
   const references=await Promise.all([
     prisma.siteSetting.findFirst({where:{OR:[{key:{in:["home.hero.image","home.hero.logo","home.card.2026.image","concert.2026.image"]}},{key:{startsWith:"visual:image:"}}],value:{equals:url}},select:{key:true}}),
     prisma.event.findFirst({where:{published:true,deletedAt:null,OR:[{heroUrl:url},{logoUrl:url}]},select:{id:true}}),
     prisma.winner.findFirst({where:{photoUrl:url,event:{published:true,deletedAt:null}},select:{id:true}}),
     prisma.participant.findFirst({where:{visible:true,deletedAt:null,photoUrl:url,event:{published:true,deletedAt:null}},select:{id:true}}),
     prisma.news.findFirst({where:{...publishedNewsWhere(),coverUrl:url},select:{id:true}}),
     prisma.video.findFirst({where:{published:true,deletedAt:null,posterUrl:url,OR:[{eventId:null},{event:{published:true,deletedAt:null}}]},select:{id:true}}),
     prisma.photo.findFirst({where:{url,album:{published:true,deletedAt:null,OR:[{eventId:null},{event:{published:true,deletedAt:null}}]}},select:{id:true}}),
   ]);
   if(!references.some(Boolean))return new NextResponse(null,{status:404});
 }
 try{const content=isCloudStorageKey(asset.storageKey)?await getCloudFile("media",asset.storageKey):new Uint8Array(await readFile(path.join(process.env.PUBLIC_MEDIA_DIR||path.join(process.cwd(),".flyvision-media"),asset.storageKey)));return new NextResponse(content,{headers:{"Content-Type":asset.mimeType,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});}catch{return new NextResponse(null,{status:404});}
}
