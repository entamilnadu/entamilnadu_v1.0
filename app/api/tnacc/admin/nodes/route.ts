import { requireTnaccRole } from "@/tnacc/lib/server";

export async function GET() {
  const actor = await requireTnaccRole(["platform_admin", "college_admin"]);
  if ("response" in actor) return actor.response;
  let query = actor.admin.from("tnacc_nodes")
    .select("id,college_id,node_name,status,hardware,capabilities,agent_version,last_seen_at,last_health,last_resource_report,created_at")
    .order("created_at", { ascending: false });
  if (actor.membership.role === "college_admin" && actor.membership.college_id) query = query.eq("college_id", actor.membership.college_id);
  const { data, error } = await query.limit(500);
  if (error) return Response.json({ error: "Could not load TNACC nodes." }, { status: 500 });
  return Response.json({ nodes: data || [] });
}
