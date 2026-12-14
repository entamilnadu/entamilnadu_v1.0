import {notFound} from "next/navigation";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import PublicToolsExplorer from "./PublicToolsExplorer";
export const dynamic="force-dynamic";
export default async function Page(){
 const flags=await getFeatureFlags();
 if(!flags.instantApps||!flags.publicToolApi||!process.env.UPSTASH_REDIS_REST_URL||!process.env.UPSTASH_REDIS_REST_TOKEN)notFound();
 return <PublicToolsExplorer/>;
}
