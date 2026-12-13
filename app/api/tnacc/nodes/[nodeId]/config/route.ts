import { authenticateNode, signNodeConfiguration } from "@/tnacc/lib/server";

export async function GET(request: Request, context: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = await context.params;
  const auth = await authenticateNode(request, nodeId);
  if (!auth) return Response.json({ error: "Invalid node credential." }, { status: 401 });
  if (auth.disabled) return Response.json({ error: "Node is disabled." }, { status: 403 });
  if (auth.node.status !== "approved") {
    return Response.json({ status: "pending_approval" }, { status: 202 });
  }

  const { data: config, error } = await auth.admin.from("tnacc_node_configs")
    .select("version,config_json,created_at").eq("node_id", nodeId).eq("status", "active").maybeSingle();
  if (error) return Response.json({ error: "Could not load node configuration." }, { status: 500 });
  if (!config) return Response.json({ status: "awaiting_configuration" }, { status: 202 });

  try {
    const envelope = signNodeConfiguration({
      node_id: nodeId,
      version: config.version,
      issued_at: new Date().toISOString(),
      config: config.config_json
    });
    return Response.json(envelope, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "TNACC configuration signing is unavailable." }, { status: 503 });
  }
}
