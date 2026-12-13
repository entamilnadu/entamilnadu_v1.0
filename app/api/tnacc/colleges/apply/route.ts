import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { collegeApplicationSchema } from "@/tnacc/lib/validation";

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = request.headers.get("x-real-ip") || forwarded || "unknown";
  const limit = await checkRateLimit("tnacc:college-apply:" + ip, 8);
  if (!limit.allowed) return Response.json({ error: "Too many applications from this network. Please try again later." }, { status: 429 });

  const parsed = collegeApplicationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please check the institution and coordinator details.", issues: parsed.error.flatten() }, { status: 400 });

  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "TNACC applications are not configured. Contact the platform administrator." }, { status: 503 });
  const values = parsed.data;
  const email = values.contact_email.toLowerCase();
  const { data: existing, error: lookupError } = await admin.from("tnacc_college_applications")
    .select("id").eq("status", "pending").eq("contact_email", email).limit(1).maybeSingle();
  if (lookupError) return Response.json({ error: "Could not verify an existing application." }, { status: 500 });
  if (existing) return Response.json({ error: "A pending application already exists for this email address." }, { status: 409 });

  const { data, error } = await admin.from("tnacc_college_applications").insert({
    ...values, website: values.website || null, contact_phone: values.contact_phone || null, contact_email: email
  }).select("id,status,created_at").single();
  if (error?.code === "23505") return Response.json({ error: "A pending application already exists for this email address." }, { status: 409 });
  if (error) return Response.json({ error: "Application could not be saved. Please try again later." }, { status: 500 });
  return Response.json({ ok: true, application: data }, { status: 201 });
}
