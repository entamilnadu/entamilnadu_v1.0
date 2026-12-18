import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";

const sqlFiles=readdirSync("supabase").filter(name=>name.endsWith(".sql"));
const sql=Object.fromEntries(sqlFiles.map(name=>[name,readFileSync(join("supabase",name),"utf8").toLowerCase()]));
const allSql=Object.values(sql).join("\n");
const tables=new Set<string>();
for(const source of Object.values(sql)){
 for(const match of source.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/g))tables.add(match[1]);
}
assert.ok(tables.size>=15,"Security audit must cover the declared public table inventory");
for(const table of tables){
 assert.match(allSql,new RegExp(`alter\\s+table\\s+(?:if\\s+exists\\s+)?public\\.${table}\\s+enable\\s+row\\s+level\\s+security`),`${table} must enable RLS`);
}

const securityDefiners=[...allSql.matchAll(/create\s+or\s+replace\s+function\s+public\.([a-z0-9_]+)[\s\S]*?security\s+definer([\s\S]*?)as\s+\$\$/g)];
assert.ok(securityDefiners.length>=8,"Security audit must inspect the privileged function inventory");
for(const [,name,between] of securityDefiners){
 assert.match(between,/set\s+search_path\s*=/,`${name} must pin its search_path`);
}
assert.match(sql["schema.sql"],/function public\.handle_new_user\(\)[\s\S]*security definer set search_path=''/,
 "Auth user trigger must use an empty search_path and schema-qualified target");

const storefront=sql["storefront-orders.sql"];
assert.match(storefront,/storefront_orders enable row level security;\s*alter table public\.storefront_orders force row level security/);
assert.match(storefront,/storefront_order_items enable row level security;\s*alter table public\.storefront_order_items force row level security/);
assert.match(storefront,/storefront_order_events enable row level security;\s*alter table public\.storefront_order_events force row level security/);
assert.match(storefront,/revoke all on public\.storefront_orders,public\.storefront_order_items,public\.storefront_order_events from public,anon,authenticated/);
assert.match(storefront,/grant execute on function public\.create_storefront_order\(text,text,text,jsonb\) to service_role/);
assert.match(storefront,/only an organization owner may manage membership/);
assert.match(storefront,/if v_target_role='owner' then/);
for(const file of ["feature-flags.sql","model-catalogue.sql","my-connect-identity.sql","my-connect-signals.sql"]){
 assert.match(sql[file],/enable row level security/);
 assert.match(sql[file],/revoke all on [^;]+ from anon,\s*authenticated/);
}

const checkout=readFileSync("app/api/donations/checkout/route.ts","utf8");
const callback=readFileSync("app/api/donations/callback/route.ts","utf8");
const payu=readFileSync("lib/donations/payu.ts","utf8");
assert.match(checkout,/getFeatureFlags\(\)[\s\S]*\.donations/);
assert.match(checkout,/request\.headers\.get\("origin"\)!==config\.origin/);
assert.match(checkout,/readBoundedBody\(request,2048\)/);
assert.match(callback,/authenticatedDonation\(config/);
assert.match(callback,/verifyCapturedDonation\(config,result\)/);
assert.match(callback,/Payment is unconfirmed/);
assert.match(payu,/row\.unmappedstatus!=="captured"/);
assert.match(payu,/donationPaise\(String\(row\.amt\)\)===donationPaise\(donation\.amount\)/);
assert.match(payu,/redirect:"error"[\s\S]*AbortSignal\.timeout\(8000\)/);
assert.match(payu,/form\.getAll\(name\)\.length!==1/);

const env=readFileSync(".env.example","utf8");
assert.match(env,/^PLATFORM_ADMIN_TOKEN=/m);
assert.doesNotMatch(env,/NEXT_PUBLIC_(?:PAYU|.*MERCHANT|.*SERVICE_ROLE|.*API_KEYS)/i,"Privileged secrets must never be documented as browser variables");
console.log(`Supabase security source audit passed for ${tables.size} RLS tables, ${securityDefiners.length} SECURITY DEFINER functions, and PayU verification boundaries`);
