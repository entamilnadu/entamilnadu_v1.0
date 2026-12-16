import {CONSORTIUM_NAME} from "@/tnacc/lib/branding";
import AdminConsole from "@/tnacc/components/AdminConsole";

export const metadata = {
  title: CONSORTIUM_NAME+" administration",
  description: "Review colleges, approve compute nodes, and publish signed node configuration."
};

export default function TnaccAdminPage() {
  return (
    <main className="min-h-screen bg-[#f7f5f0] px-4 py-10 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between">
          <a href="/tnacc" className="text-sm font-semibold text-stone-500 hover:text-stone-900">{CONSORTIUM_NAME} onboarding</a>
          <span className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-600">CONTROL PLANE</span>
        </header>
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-800">Federated operations</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{CONSORTIUM_NAME} administration</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">Manage institution applications, issue secure node enrollment tokens, approve institution nodes, and publish signed desired configuration. Sign in with an assigned consortium role.</p>
        </div>
        <AdminConsole />
      </div>
    </main>
  );
}
