import { z } from "zod";
import { requireTnaccRole } from "@/tnacc/lib/server";

const bodySchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  review_notes: z.string().trim().max(2000).optional().default("")
}).strict();

export async function PATCH(request: Request, context: { params: Promise<{ applicationId: string }> }) {
  const actor = await requireTnaccRole(["platform_admin"]);
  if ("response" in actor) return actor.response;
  const { applicationId } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "A valid approval or rejection decision is required." }, { status: 400 });

  const { data, error } = await actor.admin.rpc("tnacc_review_college_application", {
    p_application_id: applicationId,
    p_decision: parsed.data.decision,
    p_reviewer_id: actor.user.id,
    p_review_notes: parsed.data.review_notes
  });
  if (error) {
    const status = error.code === "P0002" ? 404 : error.code === "P0001" ? 409 : error.code === "42501" ? 403 : 500;
    return Response.json({ error: status === 500 ? "Could not review the application." : error.message }, { status });
  }
  return Response.json({ ok: true, review: data });
}
