"use client";
import {CONSORTIUM_NAME} from "@/tnacc/lib/branding";

import { FormEvent, useState } from "react";

const contributionOptions = [
  ["gpu_server", "GPU server"],
  ["cpu_server", "CPU server"],
  ["research", "Research and model evaluation"],
  ["software", "Software and student developer team"],
  ["network_storage", "Network, storage or hosting"],
  ["other", "Other contribution"]
] as const;

export default function CollegeApplicationForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/tnacc/colleges/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Application could not be submitted.");
      setMessage({ type: "success", text: "Application received. "+CONSORTIUM_NAME+" will review the institution details and contact the nominated coordinator." });
      form.reset();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const fieldClass = "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-700 focus:ring-2 focus:ring-orange-100";
  const labelClass = "block text-sm font-medium text-stone-700";

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>College / institution name
          <input required name="college_name" minLength={3} maxLength={180} className={fieldClass} placeholder="Institution name" />
        </label>
        <label className={labelClass}>District
          <input required name="district" maxLength={100} className={fieldClass} placeholder="e.g. Coimbatore" />
        </label>
      </div>
      <label className={labelClass}>Institution website <span className="font-normal text-stone-400">(optional)</span>
        <input name="website" type="url" maxLength={300} className={fieldClass} placeholder="https://college.edu.in" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>Coordinator name
          <input required name="contact_name" maxLength={120} className={fieldClass} placeholder="Faculty or institutional coordinator" />
        </label>
        <label className={labelClass}>Official email
          <input required name="contact_email" type="email" maxLength={254} className={fieldClass} placeholder="name@college.edu.in" />
        </label>
      </div>
      <label className={labelClass}>Phone <span className="font-normal text-stone-400">(optional)</span>
        <input name="contact_phone" type="tel" maxLength={30} className={fieldClass} placeholder="+91 ..." />
      </label>
      <label className={labelClass}>What can your institution contribute?
        <select required name="contribution_type" defaultValue="" className={fieldClass}>
          <option value="" disabled>Select a contribution</option>
          {contributionOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className={labelClass}>Available infrastructure or notes <span className="font-normal text-stone-400">(optional)</span>
        <textarea name="notes" rows={4} maxLength={3000} className={fieldClass} placeholder="GPU model/count, RAM, storage, bandwidth, research interests, or student team..." />
      </label>
      {message && (
        <div role="status" className={message.type === "success" ? "rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" : "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"}>
          {message.text}
        </div>
      )}
      <button disabled={busy} className="w-full rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-900 disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? "Submitting..." : "Submit college interest"}
      </button>
      <p className="text-xs leading-5 text-stone-500">Submitting this form expresses interest only. It does not automatically approve membership or connect any server.</p>
    </form>
  );
}
