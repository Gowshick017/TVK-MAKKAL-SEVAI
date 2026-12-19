import { fetchHealthStatus, type HealthStatus } from "@/lib/api";

async function getInitialHealth(): Promise<HealthStatus | null> {
  try {
    return await fetchHealthStatus();
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const health = await getInitialHealth();

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-6 py-12">
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
          <span>Constituency 96</span>
          <span>•</span>
          <span>திருச்செங்கோடு</span>
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          TVK Makkal Sevai — Tiruchengode
        </h1>

        <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Digital citizen grievance and public service platform for Tiruchengode
          Assembly Constituency (96), Namakkal District.
        </p>

        <div className="grid gap-4 pt-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Citizen Grievances
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Submit needs and complaints with transparent ticket tracking.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              Bilingual Access
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Designed for Tamil (தமிழ்) and English public service workflows.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">
              API &amp; Security Core
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              FastAPI, JWT RBAC, and MySQL 8.0 foundation active.
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-12 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-slate-900">
            Backend Health Status
          </span>
          {health ? (
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
              {health.status.toUpperCase()} • DB: {health.database}
            </span>
          ) : (
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              API offline during static/build check
            </span>
          )}
        </div>
      </footer>
    </main>
  );
}
