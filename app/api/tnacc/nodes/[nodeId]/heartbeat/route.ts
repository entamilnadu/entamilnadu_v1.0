import { authenticateNode } from "@/tnacc/lib/server";
import { heartbeatSchema } from "@/tnacc/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = await context.params;
  const auth = await authenticateNode(request, nodeId);
  if (!auth) return Response.json({ error: "Invalid node credential." }, { status: 401 });
  if (auth.disabled) return Response.json({ error: "Node is disabled." }, { status: 403 });
  const parsed = heartbeatSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid heartbeat payload." }, { status: 400 });

  const now = new Date().toISOString();
  const { error: updateError } = await auth.admin.from("tnacc_nodes").update({
    last_seen_at: now,
    last_health: parsed.data.health,
    agent_version: parsed.data.agent_version || null,
    last_resource_report: parsed.data.resources,
    updated_at: now
  }).eq("id", nodeId);
  if (updateError) return Response.json({ error: "Could not update node status." }, { status: 500 });

  const { error: insertError } = await auth.admin.from("tnacc_node_heartbeats").insert({
    node_id: nodeId,
    health: parsed.data.health,
    agent_version: parsed.data.agent_version || null,
    resources: parsed.data.resources
  });
  if (insertError) return Response.json({ error: "Node state was updated but heartbeat history could not be saved." }, { status: 500 });
  return Response.json({ ok: true, received_at: now, node_status: auth.node.status });
}
