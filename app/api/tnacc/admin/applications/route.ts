import { requireTnaccRole } from "@/tnacc/lib/server";

export async function GET() {
  const actor = await requireTnaccRole(["platform_admin"]);
  if ("response" in actor) return actor.response;
  const { data, error } = await actor.admin.from("tnacc_college_applications")
    .select("id,college_name,district,website,contact_name,contact_email,contact_phone,contribution_type,notes,status,review_notes,created_at")
    .order("created_at", { ascending: false }).limit(200);
  if (error) return Response.json({ error: "Could not load college applications." }, { status: 500 });
  return Response.json({ applications: data || [] });
}
