import { createHash, createPrivateKey, sign, timingSafeEqual } from "node:crypto";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type TnaccRole = "platform_admin" | "reviewer" | "college_admin";

export async function requireTnaccRole(allowedRoles: TnaccRole[]) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { response: Response.json({ error: "Supabase authentication is not configured." }, { status: 503 }) };
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { response: Response.json({ error: "Sign in is required." }, { status: 401 }) };

  const admin = createAdminClient();
  if (!admin) return { response: Response.json({ error: "TNACC server-side database access is not configured." }, { status: 503 }) };
  const { data: memberships, error: roleError } = await admin.from("tnacc_user_roles")
    .select("role,college_id").eq("user_id", user.id).eq("is_active", true);
  if (roleError) return { response: Response.json({ error: "Could not verify TNACC permissions." }, { status: 500 }) };
  const membership = (memberships || []).find((item: { role: string; college_id: string | null }) => allowedRoles.includes(item.role as TnaccRole));
  if (!membership) return { response: Response.json({ error: "TNACC administrator permission is required." }, { status: 403 }) };
  return { admin, user, membership: membership as { role: TnaccRole; college_id: string | null } };
}

export function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export async function authenticateNode(request: Request, nodeId: string) {
  const authorization = request.headers.get("authorization") || "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!supplied || supplied.length < 24) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const { data: node, error } = await admin.from("tnacc_nodes")
    .select("id,college_id,status,agent_token_hash").eq("id", nodeId).maybeSingle();
  if (error || !node || !node.agent_token_hash) return null;
  const actual = Buffer.from(sha256(supplied), "hex");
  const expected = Buffer.from(node.agent_token_hash, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  if (node.status === "disabled") return { node, admin, disabled: true };
  return { node, admin, disabled: false };
}

function canonicalize(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalize).join(",") + "]";
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return "{" + Object.keys(record).sort().map((key) => JSON.stringify(key) + ":" + canonicalize(record[key])).join(",") + "}";
  }
  return JSON.stringify(value) ?? "null";
}

export function signNodeConfiguration(payload: Record<string, unknown>) {
  const privatePem = process.env.TNACC_CONFIG_SIGNING_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!privatePem) throw new Error("TNACC_CONFIG_SIGNING_PRIVATE_KEY is not configured.");
  const key = createPrivateKey(privatePem);
  const signature = sign(null, Buffer.from(canonicalize(payload), "utf8"), key).toString("base64");
  return { algorithm: "Ed25519", payload, signature };
}
