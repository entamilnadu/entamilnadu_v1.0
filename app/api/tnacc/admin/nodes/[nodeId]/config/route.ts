import { z } from "zod";
import { requireTnaccRole } from "@/tnacc/lib/server";
import { nodeConfigSchema } from "@/tnacc/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ nodeId: string }> }) {
  const actor = await requireTnaccRole(["platform_admin", "college_admin"]);
  if ("response" in actor) return actor.response;
  const { nodeId } = await context.params;
  const parsed = nodeConfigSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid node configuration.", issues: parsed.error.flatten() }, { status: 400 });

  const { data: node, error: nodeError } = await actor.admin.from("tnacc_nodes")
    .select("id,college_id,status").eq("id", nodeId).maybeSingle();
  if (nodeError || !node) return Response.json({ error: "Node not found." }, { status: 404 });
  if (actor.membership.role === "college_admin" && actor.membership.college_id !== node.college_id) {
    return Response.json({ error: "You can only configure nodes belonging to your college." }, { status: 403 });
  }
  const { data, error } = await actor.admin.rpc("tnacc_publish_node_config", {
    p_node_id: nodeId, p_config: parsed.data, p_actor_id: actor.user.id
  });
  if (error) {
    const status = error.code === "P0002" ? 404 : error.code === "P0001" ? 409 : error.code === "42501" ? 403 : 500;
    return Response.json({ error: status === 500 ? "Could not publish node configuration." : error.message }, { status });
  }
  return Response.json({ ok: true, configuration: data }, { status: 201 });
}
