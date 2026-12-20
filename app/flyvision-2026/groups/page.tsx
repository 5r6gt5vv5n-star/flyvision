import Groups from "./Groups"
import {getAtlas} from "@/lib/atlas-server"
export const dynamic="force-dynamic"
export default async function Page(){return <Groups atlas={await getAtlas("archive")}/>}
