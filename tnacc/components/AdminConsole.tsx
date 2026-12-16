"use client";
import {CONSORTIUM_NAME} from "@/tnacc/lib/branding";

import { useCallback, useEffect, useState } from "react";

type Application = {
  id: string; college_name: string; district: string; contact_name: string; contact_email: string;
  contribution_type: string; notes: string; status: string; created_at: string;
};
type College = { id: string; college_name: string; district: string; status: string };
type Node = {
  id: string; college_id: string; node_name: string; status: string; hardware: { cpu_cores?: number; ram_bytes?: number; gpus?: {name:string;memory_mb:number}[] };
  agent_version?: string | null; last_seen_at?: string | null; last_health?: string | null;
};

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-700 focus:ring-2 focus:ring-orange-100";
const buttonClass = "rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-900 disabled:opacity-50";

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Request failed.");
  return body;
}

export default function AdminConsole() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [canReviewApplications, setCanReviewApplications] = useState(false);
  const [colleges, setColleges] = useState<College[]>([]);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [collegeId, setCollegeId] = useState("");
  const [token, setToken] = useState("");
  const [selectedNode, setSelectedNode] = useState("");
  const [configText, setConfigText] = useState(JSON.stringify({
    runtime: "vllm", models: [],
    policies: { allow_public_inference: false, allow_training: false, max_gpu_utilization_percent: 90 }
  }, null, 2));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    const [applicationResult, collegeResult, nodeResult] = await Promise.allSettled([
      api("/api/tnacc/admin/applications"), api("/api/tnacc/admin/colleges"), api("/api/tnacc/admin/nodes")
    ]);
    if (applicationResult.status === "fulfilled") {
      setApplications(applicationResult.value.applications || []);
      setCanReviewApplications(true);
    } else {
      setApplications([]);
      setCanReviewApplications(false);
    }
    if (collegeResult.status === "fulfilled") {
      setColleges(collegeResult.value.colleges || []);
      setCollegeId((current) => current || collegeResult.value.colleges?.[0]?.id || "");
    }
    if (nodeResult.status === "fulfilled") {
      setNodes(nodeResult.value.nodes || []);
      setSelectedNode((current) => current || nodeResult.value.nodes?.find((item: Node) => item.status === "approved")?.id || "");
    }
    if (collegeResult.status === "rejected") setError(collegeResult.reason instanceof Error ? collegeResult.reason.message : "Could not load consortium institutions.");
    else if (nodeResult.status === "rejected") setError(nodeResult.reason instanceof Error ? nodeResult.reason.message : "Could not load consortium nodes.");
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function reviewApplication(applicationId: string, decision: "approved" | "rejected") {
    setBusy(true); setNotice(""); setError("");
    try {
      await api("/api/tnacc/admin/applications/" + applicationId, { method: "PATCH", body: JSON.stringify({ decision }) });
      setNotice("Application " + decision + ".");
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Review failed."); }
    finally { setBusy(false); }
  }

  async function changeNodeStatus(nodeId: string, status: "approved" | "disabled") {
    setBusy(true); setNotice(""); setError("");
    try {
      await api("/api/tnacc/admin/nodes/" + nodeId, { method: "PATCH", body: JSON.stringify({ status }) });
      setNotice("Node status changed to " + status + ".");
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Node update failed."); }
    finally { setBusy(false); }
  }

  async function createToken() {
    setBusy(true); setToken(""); setNotice(""); setError("");
    try {
      const result = await api("/api/tnacc/admin/nodes/enrollment-tokens", {
        method: "POST", body: JSON.stringify({ college_id: collegeId, label: "Issued from "+CONSORTIUM_NAME+" admin console", expires_in_hours: 24 })
      });
      setToken(result.token);
      setNotice("One-time enrollment token created. Copy it now; it will not be shown again.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create token."); }
    finally { setBusy(false); }
  }

  async function publishConfig() {
    if (!selectedNode) return;
    let config: unknown;
    try { config = JSON.parse(configText); }
    catch { setError("Configuration must be valid JSON."); return; }
    setBusy(true); setNotice(""); setError("");
    try {
      const result = await api("/api/tnacc/admin/nodes/" + selectedNode + "/config", { method: "POST", body: JSON.stringify(config) });
      setNotice("Configuration revision " + result.configuration.version + " published and signed.");
    } catch (err) { setError(err instanceof Error ? err.message : "Configuration could not be published."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-8">
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {canReviewApplications && <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold">College applications</h2><p className="text-sm text-stone-500">Review membership requests. Only platform administrators can approve or reject.</p></div>
          <button className={buttonClass} onClick={() => void refresh()}>Refresh</button>
        </div>
        <div className="mt-4 space-y-3">
          {applications.length === 0 && <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">No pending or historical applications.</p>}
          {applications.map((application) => (
            <article key={application.id} className="rounded-xl border border-stone-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="font-semibold">{application.college_name}</h3><p className="text-sm text-stone-500">{application.district} · {application.contact_name} · {application.contact_email}</p></div>
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium">{application.status}</span>
              </div>
              <p className="mt-2 text-sm text-stone-600">Contribution: {application.contribution_type}</p>
              {application.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-stone-500">{application.notes}</p>}
              {application.status === "pending" && <div className="mt-3 flex gap-2">
                <button disabled={busy} className={buttonClass} onClick={() => void reviewApplication(application.id, "approved")}>Approve</button>
                <button disabled={busy} className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 disabled:opacity-50" onClick={() => void reviewApplication(application.id, "rejected")}>Reject</button>
              </div>}
            </article>
          ))}
        </div>
      </section>}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Issue node enrollment token</h2>
          <p className="mt-1 text-sm text-stone-500">Tokens are single-use and expire after 24 hours.</p>
          <label className="mt-4 block text-sm font-medium">College
            <select className={inputClass + " mt-1"} value={collegeId} onChange={(event) => setCollegeId(event.target.value)}>
              <option value="">Choose an approved college</option>
              {colleges.filter((college) => college.status === "active").map((college) => <option key={college.id} value={college.id}>{college.college_name} — {college.district}</option>)}
            </select>
          </label>
          <button disabled={busy || !collegeId} className={buttonClass + " mt-3"} onClick={() => void createToken()}>Generate one-time token</button>
          {token && <div className="mt-4 rounded-xl bg-stone-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Shown once</p>
            <code className="block break-all text-xs">{token}</code>
            <button className="mt-3 text-xs font-semibold text-orange-800 underline" onClick={() => void navigator.clipboard.writeText(token)}>Copy token</button>
          </div>}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Node configuration</h2>
          <p className="mt-1 text-sm text-stone-500">Publish a validated desired-state revision. The connected agent verifies its signature before storing it.</p>
          <label className="mt-4 block text-sm font-medium">Approved node
            <select className={inputClass + " mt-1"} value={selectedNode} onChange={(event) => setSelectedNode(event.target.value)}>
              <option value="">Choose an approved node</option>
              {nodes.filter((node) => node.status === "approved").map((node) => <option key={node.id} value={node.id}>{node.node_name}</option>)}
            </select>
          </label>
          <label className="mt-3 block text-sm font-medium">Desired configuration JSON
            <textarea rows={10} spellCheck={false} className={inputClass + " mt-1 font-mono text-xs"} value={configText} onChange={(event) => setConfigText(event.target.value)} />
          </label>
          <button disabled={busy || !selectedNode} className={buttonClass + " mt-3"} onClick={() => void publishConfig()}>Validate and publish</button>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Registered compute nodes</h2>
        <p className="mb-4 text-sm text-stone-500">Newly enrolled nodes remain isolated until an administrator approves them.</p>
        <div className="space-y-3">
          {nodes.length === 0 && <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">No nodes enrolled yet.</p>}
          {nodes.map((node) => (
            <article key={node.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-4">
              <div>
                <h3 className="font-semibold">{node.node_name}</h3>
                <p className="text-xs text-stone-500">CPU: {node.hardware?.cpu_cores ?? "—"} cores · RAM: {node.hardware?.ram_bytes ? Math.round(node.hardware.ram_bytes / 1024 / 1024 / 1024) + " GB" : "—"} · GPUs: {node.hardware?.gpus?.length ?? 0}</p>
                <p className="mt-1 text-xs text-stone-500">Status: {node.status} · Health: {node.last_health || "not reported"} · Last seen: {node.last_seen_at ? new Date(node.last_seen_at).toLocaleString() : "never"}</p>
              </div>
              <div className="flex gap-2">
                {node.status === "pending_approval" && <button disabled={busy} className={buttonClass} onClick={() => void changeNodeStatus(node.id, "approved")}>Approve node</button>}
                {node.status === "approved" && <button disabled={busy} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50" onClick={() => void changeNodeStatus(node.id, "disabled")}>Disable</button>}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
