import {getFeatureFlags} from "@/lib/server-feature-flags";
export const dynamic="force-dynamic";
export async function GET(){
 return Response.json(await getFeatureFlags(),{headers:{"Cache-Control":"no-store"}});
}
