import 'server-only';
import { sessionKey as secret } from "@/lib/admin-env";
import { allowed, matches, sampleSize } from "@/lib/upload-policy";
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';

const bucket = 'flyvision-files';
const keyPattern = /^[a-f0-9-]{36}$/;
const storageConfig = () => ({endpoint:process.env.AWS_ENDPOINT_URL_S3,region:process.env.AWS_REGION,accessKeyId:process.env.AWS_ACCESS_KEY_ID,secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY});
export const objectStorageReady = () => Object.values(storageConfig()).every(Boolean);
let client: S3Client | undefined;
function s3() {
  const {endpoint,region,accessKeyId,secretAccessKey}=storageConfig();
  if(!endpoint||!region||!accessKeyId||!secretAccessKey)throw Error('Cloud storage is not configured');
  return client ??= new S3Client({endpoint,region,credentials:{accessKeyId,secretAccessKey},forcePathStyle:true,requestChecksumCalculation:'WHEN_REQUIRED'});
}
export const cloudStorageKey = (id:string) => `s3:${id}`;
export const isCloudStorageKey = (key:string) => key.startsWith('s3:')&&keyPattern.test(key.slice(3));
function objectKey(kind:UploadKind,id:string) {
  if(!keyPattern.test(id))throw Error('Invalid storage key');
  return `${kind}/${id}`;
}
function pendingKey(id:string){return objectKey('pending',id);}
type UploadKind = 'media'|'material'|'pending';
const infoSchema=z.object({id:z.string().uuid(),owner:z.string().min(1),kind:z.enum(['media','material']),name:z.string().min(1).max(200),mimeType:z.string().min(1).max(150),bytes:z.number().int().positive(),actId:z.string().max(100).optional()});
export type UploadInfo=z.infer<typeof infoSchema>;
const inputSchema=infoSchema.omit({id:true,owner:true,kind:true});
export const uploadInput=(value:unknown)=>inputSchema.safeParse(value);

export async function beginObjectUpload(input:Omit<UploadInfo,'id'>) {
  secret();
  const info:UploadInfo={...input,id:randomUUID()};
  const url=await getSignedUrl(s3(),new PutObjectCommand({Bucket:bucket,Key:pendingKey(info.id),ContentType:info.mimeType}),{expiresIn:900,signableHeaders:new Set(['content-type'])});
  const token=await new SignJWT(info).setProtectedHeader({alg:'HS256'}).setAudience('flyvision-upload').setExpirationTime('20m').sign(secret());
  return {url,token};
}
export async function authorizeObjectUpload(token:unknown,owner:string,kind:'media'|'material') {
  if(typeof token!=='string'||token.length>3000||!process.env.SESSION_SECRET)return null;
  try {const {payload}=await jwtVerify(token,secret(),{audience:'flyvision-upload',algorithms:['HS256']});const parsed=infoSchema.safeParse(payload);return parsed.success&&parsed.data.owner===owner&&parsed.data.kind===kind?parsed.data:null;}catch{return null;}
}
export async function completeObjectUpload(info:UploadInfo) {
  if (!allowed(info,info.kind)) throw Error('Invalid upload');
  const pending=pendingKey(info.id);
  const meta=await s3().send(new HeadObjectCommand({Bucket:bucket,Key:pending}));
  if(meta.ContentLength!==info.bytes||meta.ContentType!==info.mimeType)throw Error('Uploaded file does not match the request');
  if (!meta.ETag) throw Error('Missing object version');
  async function part(first: number, last: number) {
    const response = await s3().send(new GetObjectCommand({
      Bucket: bucket, Key: pending, Range: "bytes="+first+"-"+last, IfMatch: meta.ETag,
    }));
    if (!response.Body || response.ContentLength !== last-first+1 || response.ETag !== meta.ETag) throw Error('Invalid object range');
    return response.Body.transformToByteArray();
  }
  const head = await part(0, Math.min(info.bytes, sampleSize)-1);
  const tail = info.bytes <= sampleSize ? head : await part(info.bytes-sampleSize, info.bytes-1);
  if (!matches(info.mimeType,info.bytes,head,tail)) throw Error('Invalid file contents');
  // Copy to a key that is never writable using the browser's temporary upload URL.
  await s3().send(new CopyObjectCommand({Bucket:bucket,Key:objectKey(info.kind,info.id),CopySource:`${bucket}/${pending}`,CopySourceIfMatch:meta.ETag}));
  return cloudStorageKey(info.id);
}
export async function removePendingUpload(info:UploadInfo){await s3().send(new DeleteObjectCommand({Bucket:bucket,Key:pendingKey(info.id)}));}
export async function putCloudFile(kind:'media'|'material',id:string,bytes:Uint8Array,mimeType:string){
  await s3().send(new PutObjectCommand({Bucket:bucket,Key:objectKey(kind,id),Body:bytes,ContentType:mimeType,ContentLength:bytes.length}));
  return cloudStorageKey(id);
}
export async function getCloudFile(kind:'media'|'material',key:string,range?:string){
  if(!isCloudStorageKey(key))throw Error('Invalid cloud storage key');
  const output=await s3().send(new GetObjectCommand({Bucket:bucket,Key:objectKey(kind,key.slice(3)),Range:range}));
  if(!output.Body)throw Error('File not found');
  return output.Body.transformToWebStream();
}
export async function deleteCloudFile(kind:'media'|'material',key:string){
  if(!isCloudStorageKey(key))throw Error('Invalid cloud storage key');
  await s3().send(new DeleteObjectCommand({Bucket:bucket,Key:objectKey(kind,key.slice(3))}));
}
