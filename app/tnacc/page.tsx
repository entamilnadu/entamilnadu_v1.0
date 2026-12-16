import {CONSORTIUM_NAME} from "@/tnacc/lib/branding";
import CollegeApplicationForm from "@/tnacc/components/CollegeApplicationForm";

export const metadata = {
  title: CONSORTIUM_NAME+" — Institution onboarding",
  description: "Register your institution’s interest in "+CONSORTIUM_NAME+", a proposed shared AI compute network for India."
};

export default function TnaccPage() {
  return (
    <main className="min-h-screen bg-[#f7f5f0] px-4 py-10 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex items-center justify-between">
          <a href="/" className="text-sm font-semibold tracking-tight text-stone-500 hover:text-stone-900">entamilnadu.ai</a>
          <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold tracking-wide text-orange-900">PILOT ONBOARDING</span>
        </header>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-start">
          <section className="pt-3">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-orange-800">{CONSORTIUM_NAME}</p>
            <h1 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Connect your institution to a shared AI compute network.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-stone-600">{CONSORTIUM_NAME} aims to bring institutions across India together to host open-weight AI models and share inference capacity with students, researchers, startups and developers.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                ["Federated by design", "Your institution retains control of its servers."],
                ["Free developer access", "Shared capacity is allocated with fair-use limits."],
                ["Research and startups", "Support academic work and local innovation."],
                ["Secure node connection", "Outbound authenticated communication; no remote shell."]
              ].map(([title, description]) => (
                <div key={title} className="rounded-2xl border border-stone-200 bg-white/70 p-4">
                  <h2 className="text-sm font-semibold">{title}</h2>
                  <p className="mt-1 text-sm leading-6 text-stone-500">{description}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
              <p className="text-sm font-semibold text-orange-950">How onboarding works</p>
              <ol className="mt-3 space-y-2 text-sm leading-6 text-orange-950/80">
                <li>01 · Submit institution and coordinator details.</li>
                <li>02 · The consortium reviews membership and infrastructure readiness.</li>
                <li>03 · An approved institution receives a one-time node enrollment token.</li>
                <li>04 · Install the node agent and connect securely to central configuration.</li>
              </ol>
            </div>
          </section>
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight">Institution expression of interest</h2>
            <p className="mb-6 mt-2 text-sm leading-6 text-stone-500">Tell us who will coordinate the participation and what your institution can contribute.</p>
            <CollegeApplicationForm />
          </section>
        </div>
        <footer className="mt-12 border-t border-stone-200 pt-5 text-xs text-stone-400">{CONSORTIUM_NAME} is a proposed federated consortium. Membership and node access are subject to institutional verification and approval.</footer>
      </div>
    </main>
  );
}
