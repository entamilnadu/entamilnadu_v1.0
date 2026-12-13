import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireTnaccRole, sha256 } from "@/tnacc/lib/server";

const bodySchema = z.object({
  college_id: z.string().uuid(),
  label: z.string().trim().max(100).optional().default(""),
  expires_in_hours: z.number().int().min(1).max(168).optional().default(24)
}).strict();

export async function POST(request: Request) {
  const actor = await requireTnaccRole(["platform_admin", "college_admin"]);
  if ("response" in actor) return actor.response;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid college or token expiry." }, { status: 400 });
  if (actor.membership.role === "college_admin" && actor.membership.college_id !== parsed.data.college_id) {
    return Response.json({ error: "You can only issue enrollment tokens for your own college." }, { status: 403 });
  }

  const { data: college, error: collegeError } = await actor.admin.from("tnacc_colleges")
    .select("id,status").eq("id", parsed.data.college_id).maybeSingle();
  if (collegeError || !college) return Response.json({ error: "College not found." }, { status: 404 });
  if (college.status !== "active") return Response.json({ error: "This college is not active." }, { status: 409 });

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + parsed.data.expires_in_hours * 60 * 60 * 1000).toISOString();
  const { data, error } = await actor.admin.from("tnacc_enrollment_tokens").insert({
    college_id: parsed.data.college_id,
    token_hash: sha256(token),
    label: parsed.data.label,
    created_by: actor.user.id,
    expires_at: expiresAt
  }).select("id,expires_at").single();

  if (error || !data) return Response.json({ error: "Could not create an enrollment token." }, { status: 500 });
  await actor.admin.from("tnacc_audit_logs").insert({
    actor_id: actor.user.id,
    college_id: parsed.data.college_id,
    action: "node_enrollment_token.created",
    details: { token_id: data.id, expires_at: data.expires_at }
  });
  return Response.json({ token, token_id: data.id, expires_at: data.expires_at, warning: "Copy this token now. It will not be shown again." }, { status: 201 });
}
