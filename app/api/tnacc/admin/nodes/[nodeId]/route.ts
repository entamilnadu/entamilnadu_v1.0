import { z } from "zod";
import { requireTnaccRole } from "@/tnacc/lib/server";

const bodySchema = z.object({ status: z.enum(["approved", "disabled"]) }).strict();

export async function PATCH(request: Request, context: { params: Promise<{ nodeId: string }> }) {
  const actor = await requireTnaccRole(["platform_admin", "college_admin"]);
  if ("response" in actor) return actor.response;
  const { nodeId } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid node status." }, { status: 400 });

  const { data: node, error: lookupError } = await actor.admin.from("tnacc_nodes")
    .select("id,college_id,status").eq("id", nodeId).maybeSingle();
  if (lookupError || !node) return Response.json({ error: "Node not found." }, { status: 404 });
  if (actor.membership.role === "college_admin" && actor.membership.college_id !== node.college_id) {
    return Response.json({ error: "You can only manage nodes belonging to your college." }, { status: 403 });
  }
  if (parsed.data.status === "approved" && node.status === "disabled") {
    return Response.json({ error: "A disabled node must be re-enrolled before it can be approved." }, { status: 409 });
  }
  const { data, error } = await actor.admin.from("tnacc_nodes")
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq("id", nodeId).select("id,college_id,node_name,status").single();
  if (error || !data) return Response.json({ error: "Could not update node status." }, { status: 500 });
  await actor.admin.from("tnacc_audit_logs").insert({
    actor_id: actor.user.id, college_id: node.college_id, node_id: nodeId,
    action: "node.status_changed", details: { status: parsed.data.status }
  });
  return Response.json({ node: data });
}
