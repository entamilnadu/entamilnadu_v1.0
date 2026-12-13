import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { enrollmentSchema } from "@/tnacc/lib/validation";
import { sha256 } from "@/tnacc/lib/server";

export async function POST(request: Request) {
  const parsed = enrollmentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid enrollment request.", issues: parsed.error.flatten() }, { status: 400 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "TNACC control plane is not configured." }, { status: 503 });

  const agentToken = randomBytes(32).toString("base64url");
  const { data, error } = await admin.rpc("tnacc_redeem_enrollment_token", {
    p_token_hash: sha256(parsed.data.token),
    p_node_name: parsed.data.node_name,
    p_hardware: parsed.data.hardware,
    p_capabilities: parsed.data.capabilities,
    p_agent_token_hash: sha256(agentToken)
  });
  if (error || !data?.node_id) {
    const status = error?.code === "23505" ? 409 : error?.code === "P0001" ? 401 : 500;
    return Response.json({ error: status === 500 ? "Node enrollment failed." : error?.message || "Enrollment failed." }, { status });
  }

  await admin.from("tnacc_nodes").update({ agent_version: parsed.data.agent_version }).eq("id", data.node_id);
  await admin.from("tnacc_audit_logs").insert({
    college_id: data.college_id, node_id: data.node_id, action: "node.enrolled",
    details: { node_name: parsed.data.node_name, status: data.status }
  });
  return Response.json({
    node_id: data.node_id,
    college_id: data.college_id,
    status: data.status,
    agent_token: agentToken,
    warning: "Store this node credential securely. It is returned only once."
  }, { status: 201 });
}
