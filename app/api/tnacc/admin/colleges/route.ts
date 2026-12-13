import { requireTnaccRole } from "@/tnacc/lib/server";

export async function GET() {
  const actor = await requireTnaccRole(["platform_admin", "college_admin"]);
  if ("response" in actor) return actor.response;
  let query = actor.admin.from("tnacc_colleges").select("id,college_name,district,status,created_at").order("college_name");
  if (actor.membership.role === "college_admin" && actor.membership.college_id) query = query.eq("id", actor.membership.college_id);
  const { data, error } = await query.limit(500);
  if (error) return Response.json({ error: "Could not load TNACC colleges." }, { status: 500 });
  return Response.json({ colleges: data || [] });
}
