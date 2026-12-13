import {notFound} from "next/navigation";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import Desktop from "./Desktop";
export const dynamic="force-dynamic";
export default async function Page(){const flags=await getFeatureFlags();if(!flags.myDesktop)notFound();return <Desktop initialFlags={flags}/>;}
