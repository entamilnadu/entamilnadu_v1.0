import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {canTransitionOrderStatus,isStorefrontSlug,isValidStorefrontQuantity} from "../lib/storefront/order-policy";
import {parseRupeesToPaise} from "../lib/storefront/price";
import {projectPublicStorefrontItems,projectPublicStorefrontProfile} from "../lib/storefront/public-projection";
const read=(p:string)=>readFileSync(p,"utf8");
const sql=read("supabase/storefront-orders.sql"),org=read("lib/auth/organization-context.ts"),roles=read("lib/auth/roles.ts");
const create=read("app/api/orders/route.ts"),inbox=read("app/api/orders/inbox/route.ts"),store=read("app/api/storefront/route.ts"),items=read("app/api/storefront/items/route.ts");
const members=read("app/api/organizations/members/route.ts");
const publicRoute=read("app/api/storefront/[slug]/route.ts"),publicPage=read("app/s/[slug]/page.tsx"),panel=read("app/OurShopStorefront.tsx"),flags=read("lib/feature-flags.ts"),desktop=read("app/my-desktop/Desktop.tsx");
assert.match(sql,/create table if not exists public\.organization_members/);assert.match(sql,/after insert on auth\.users/);
assert.match(sql,/public\.has_org_role\(organization_id,array\['owner','admin','manager'\]\)/);assert.match(sql,/force row level security/i);
assert.match(sql,/create_storefront_order[\s\S]*security definer set search_path=''/);assert.match(sql,/i\.organization_id=v_store\.organization_id and i\.is_active=true/);
assert.match(sql,/payment_status text not null default 'unpaid'/);assert.match(sql,/grant update\(order_status,updated_at\)/i);
assert.match(sql,/create or replace function public\.guard_storefront_order_status_transition\(\)[\s\S]*received' and new\.order_status in\('accepted','rejected','cancelled'\)[\s\S]*accepted' and new\.order_status in\('fulfilled','cancelled'\)/);
assert.match(sql,/create trigger storefront_order_status_transition_guard before update of order_status on public\.storefront_orders/);
assert.match(sql,/grant execute on function public\.create_storefront_order\(text,text,text,jsonb\) to service_role/);assert.match(sql,/record_storefront_order_event/);
assert.match(org,/\.eq\("user_id",userId\)/);assert.match(org,/memberships\.find\(item=>item\.organization_id===requested\)/);
assert.match(roles,/manage:\["owner","admin","manager"\]/);assert.match(create,/checkRateLimit/);assert.match(create,/durable:true/);assert.match(create,/createAdminClient/);
assert.match(create,/create_storefront_order/);assert.match(create,/Payment has not been collected/);
assert.match(inbox,/resolveOrganizationContext/);assert.match(inbox,/hasOrganizationPermission\(resolved\.context\.role,"manage"\)/);
assert.match(inbox,/\.eq\("organization_id",resolved\.context\.organizationId\)/);assert.match(inbox,/\.eq\("order_status",current\.order_status\)/);assert.doesNotMatch(inbox,/payment_status\s*:/);
assert.match(store,/hasOrganizationPermission/);assert.match(items,/hasOrganizationPermission/);assert.match(items,/export async function PATCH/);assert.match(items,/\.eq\("organization_id",resolved\.context\.organizationId\)/);assert.match(items,/hasOrganizationPermission\(resolved\.context\.role,"manage"\)/);assert.match(items,/body\.isActive/);assert.match(items,/Number\.isSafeInteger\(body\.pricePaise\)/);assert.match(panel,/api\/storefront\/items/);assert.match(panel,/is_active\?t\("பட்டியலிலிருந்து மறை","Deactivate"\)/);assert.match(store,/getFeatureFlags/);assert.match(items,/getFeatureFlags/);assert.match(inbox,/getFeatureFlags/);assert.match(publicRoute,/projectPublicStorefrontProfile\(store\)/);assert.match(publicRoute,/projectPublicStorefrontItems\(items\)/);assert.doesNotMatch(publicRoute,/storefront:store[,}]/);assert.match(publicRoute,/getFeatureFlags/);
assert.match(flags,/one2Storefront:false/);assert.match(flags,/!flags\.myDesktop/);assert.match(desktop,/storefrontEnabled=\{flags\.one2Storefront\}/);
assert.match(publicPage,/api\/orders/);assert.match(publicPage,/Payment has not been collected/);assert.match(panel,/api\/orders\/inbox/);assert.match(panel,/api\/storefront\/items/);
assert.equal(parseRupeesToPaise("0"),0);assert.equal(parseRupeesToPaise("12"),1200);assert.equal(parseRupeesToPaise("12.3"),1230);assert.equal(parseRupeesToPaise("12.34"),1234);assert.equal(parseRupeesToPaise("0001.05"),105);assert.equal(parseRupeesToPaise(" 12.34 "),1234);assert.equal(parseRupeesToPaise(""),null);assert.equal(parseRupeesToPaise("-1"),null);assert.equal(parseRupeesToPaise("1.234"),null);assert.equal(parseRupeesToPaise("1e3"),null);assert.equal(parseRupeesToPaise("12345678901"),null);
assert.equal(isStorefrontSlug("tamil-kadai"),true);assert.equal(isStorefrontSlug("Bad slug"),false);assert.equal(isStorefrontSlug("ab"),false);
assert.equal(isValidStorefrontQuantity(1),true);assert.equal(isValidStorefrontQuantity(99),true);assert.equal(isValidStorefrontQuantity(0),false);assert.equal(isValidStorefrontQuantity(1.5),false);assert.equal(isValidStorefrontQuantity(100),false);
assert.equal(canTransitionOrderStatus("received","accepted"),true);assert.equal(canTransitionOrderStatus("accepted","fulfilled"),true);
assert.equal(canTransitionOrderStatus("received","fulfilled"),false);assert.equal(canTransitionOrderStatus("fulfilled","cancelled"),false);assert.equal(canTransitionOrderStatus("cancelled","accepted"),false);
const orderStatuses=["received","accepted","rejected","fulfilled","cancelled"];
const permittedOrderTransitions=new Set(["received>accepted","received>rejected","received>cancelled","accepted>fulfilled","accepted>cancelled"]);
for(const current of orderStatuses)for(const next of orderStatuses)assert.equal(canTransitionOrderStatus(current,next),permittedOrderTransitions.has(`${current}>${next}`),`Unexpected order transition ${current} → ${next}`);

assert.ok(sql.includes("manage_organization_member"));
assert.ok(sql.includes("coalesce(e->>'quantity','') !~ '^[1-9][0-9]?') then"));
assert.ok(sql.includes("Only an organization owner may manage membership."));
assert.ok(sql.includes("if v_target_role='owner' then"));
assert.ok(sql.includes("grant execute on function public.manage_organization_member"));

assert.equal((sql.match(/create or replace function public\.create_storefront_order/g)||[]).length,1,"storefront order RPC must have exactly one definition");
assert.equal(sql.split("comment on table public.storefront_order_events is 'Append-only order status history; generated by database trigger only.';").length-1,1,"storefront order event comment must appear exactly once");
assert.doesNotMatch(sql,/^\)\s+then raise exception 'Invalid item or quantity\.'; end if;/m,"orphaned duplicate SQL tail must not follow the order RPC");
assert.equal((sql.match(/\$\$/g)||[]).length%2,0,"PL/pgSQL dollar-quote delimiters must be balanced");
assert.ok(members.includes("resolveOrganizationContext"));
assert.ok(members.includes('hasOrganizationPermission(organization.role,"owner")'));
assert.ok(members.includes('p_action:"set_role"'));
assert.ok(members.includes('p_action:"remove"'));
assert.ok(panel.includes("/api/organizations/members"));
assert.ok(panel.includes("Staff members & access"));
assert.ok(panel.includes("canEditMembers"));
assert.ok(panel.includes('member.role!=="owner"'));
assert.ok(panel.includes("member.user_id!==currentUserId"));

console.log("W05 tenant-scoped storefront, catalog, staff management, order intake and payment-separation checks passed");


// Guard the executable PostgreSQL CI fixture against malformed dollar quoting.
const postgresFixture=read("scripts/test-storefront-postgres.sql").replaceAll("\r\n","\n");
assert.match(postgresFixture,/Direct status jump unexpectedly succeeded/);
assert.match(postgresFixture,/Terminal status transition unexpectedly succeeded/);
assert.match(postgresFixture,/Direct payment status mutation unexpectedly succeeded/);
assert.ok(/\nDO \$\$ BEGIN\n[^\n]*Outsider can see another tenant organization/.test(postgresFixture),"outsider assertion must use a valid double-dollar DO opener");
assert.ok(!postgresFixture.includes("\nDO $ BEGIN\n"),"single-dollar DO opener is invalid PostgreSQL syntax");

const sensitiveProfile={organization_id:"private-org",owner_id:"private-owner",billing_email:"private@example.test",slug:"tamil-kadai",display_name:"தமிழ் கடை",description:"Public shop",city:"Chennai",public_contact:null,privateNotes:"never public"};
assert.deepEqual(projectPublicStorefrontProfile(sensitiveProfile),{slug:"tamil-kadai",display_name:"தமிழ் கடை",description:"Public shop",city:"Chennai",public_contact:null});
assert.equal(projectPublicStorefrontProfile({...sensitiveProfile,slug:"Invalid Slug"}),null,"malformed profile is not projected");
const publicItems=projectPublicStorefrontItems([
 {id:"123e4567-e89b-42d3-a456-426614174001",name:"Rice",description:null,item_type:"product",price_paise:12000,currency_code:"INR",organization_id:"private-org",cost_paise:7000,stock:500,product_id:"private-product",supplier:"private-supplier"},
 {id:"123e4567-e89b-42d3-a456-426614174002",name:"Delivery",description:"Service",item_type:"service",price_paise:500,currency_code:"INR",privateInventory:{stock:100}},
 {id:"bad-id",name:"Malformed",description:null,item_type:"product",price_paise:100,currency_code:"INR"},
 {id:"123e4567-e89b-42d3-a456-426614174003",name:"Bad price",description:null,item_type:"product",price_paise:Infinity,currency_code:"INR"}
]);
assert.deepEqual(publicItems,[
 {id:"123e4567-e89b-42d3-a456-426614174001",name:"Rice",description:null,item_type:"product",price_paise:12000,currency_code:"INR"},
 {id:"123e4567-e89b-42d3-a456-426614174002",name:"Delivery",description:"Service",item_type:"service",price_paise:500,currency_code:"INR"}
]);
assert.doesNotMatch(JSON.stringify({storefront:projectPublicStorefrontProfile(sensitiveProfile),items:publicItems}),/private-org|private-owner|billing_email|privateNotes|cost_paise|stock|private-product|supplier|privateInventory/);
assert.match(publicRoute,/projectPublicStorefrontProfile\(store\)/);
assert.match(publicRoute,/projectPublicStorefrontItems\(items\)/);
assert.doesNotMatch(publicRoute,/VaultSession|accountDocumentStorage|desktop-vault|localStorage/i,"Public storefront route never reads the private account vault");
assert.match(publicRoute,/if\(!\(await getFeatureFlags\(\)\)\.one2Storefront\)/,"Public storefront access has a separate server-side feature gate");
