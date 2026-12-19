import "server-only";
import {cookies} from "next/headers";
export type Locale="ru"|"en";
export async function getLocale():Promise<Locale>{return (await cookies()).get("flyvision-language")?.value==="en"?"en":"ru";}
