import type { NextRequest } from "next/server";

// Next normalizes loopback hostnames in nextUrl. Compare the browser's
// Origin with the original Host header while keeping the scheme check.
export function sameOrigin(request:NextRequest){
 const header=request.headers.get("origin");
 if(!header)return false;
 try{
   const origin=new URL(header);
   if(origin.origin===request.nextUrl.origin)return true;
   const host=request.headers.get("host");
   if(!host||origin.host.toLowerCase()!==host.toLowerCase())return false;
   if(origin.protocol===request.nextUrl.protocol)return true;
   return origin.protocol==="https:"&&request.headers.get("x-forwarded-proto")==="https";
 }catch{return false;}
}
