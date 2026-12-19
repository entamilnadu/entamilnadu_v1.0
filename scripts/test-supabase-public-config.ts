import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolveSupabasePublicConfig} from "../lib/supabase/public-config";

const url="https://project.example.supabase.co";
assert.deepEqual(resolveSupabasePublicConfig(url,"sb_publishable_example",undefined),{url,key:"sb_publishable_example"});
assert.deepEqual(resolveSupabasePublicConfig(url,undefined,"legacy-anon-example"),{url,key:"legacy-anon-example"});
assert.deepEqual(resolveSupabasePublicConfig(url,"sb_publishable_example","legacy-anon-example"),{url,key:"sb_publishable_example"});
assert.equal(resolveSupabasePublicConfig(undefined,"sb_publishable_example",undefined),null);
assert.equal(resolveSupabasePublicConfig(url,undefined,undefined),null);

for(const path of ["lib/supabase/client.ts","lib/supabase/server.ts","middleware.ts"]){
 const source=readFileSync(path,"utf8");
 assert.match(source,/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
 assert.match(source,/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
 assert.doesNotMatch(source,/SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY/,`${path} must never read server-only keys`);
}
const admin=readFileSync("lib/supabase/admin.ts","utf8");
assert.match(admin,/SUPABASE_SECRET_KEY\|\|process\.env\.SUPABASE_SERVICE_ROLE_KEY/);
console.log("Supabase publishable-key preference, legacy fallback, and server-key boundary passed");
