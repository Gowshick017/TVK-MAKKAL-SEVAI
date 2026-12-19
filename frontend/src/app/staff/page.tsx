"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  downloadPrivateAttachment,
  fetchMe,
  getStaffTicketDetail,
  listStaffTickets,
  updateStaffTicketStatus,
  type StaffTicketDetail,
  type StaffTicketSummary,
  type UserProfile,
} from "@/lib/api";

export default function StaffDashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [tickets, setTickets] = useState<StaffTicketSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<StaffTicketDetail | null>(null);
  const [nextStatus, setNextStatus] = useState("acknowledged");
  const [remarks, setRemarks] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("tvk_token");
    if (!saved) {
      router.push("/staff/login");
      return;
    }
    fetchMe(saved)
      .then((me) => {
        if (me.role !== "staff" && me.role !== "admin") {
          router.push("/staff/login");
          return;
        }
        setToken(saved);
        setUser(me);
      })
      .catch(() => router.push("/staff/login"));
  }, [router]);

  const loadTickets = (tok: string, filter: string) => {
    listStaffTickets(tok, filter || undefined)
      .then(setTickets)
      .catch(() => setTickets([]));
  };

  useEffect(() => {
    if (token) loadTickets(token, statusFilter);
  }, [token, statusFilter]);

  const openDetail = async (id: number) => {
    if (!token) return;
    setFeedback(null);
    const detail = await getStaffTicketDetail(token, id);
    setSelected(detail);
    setResolutionNotes(detail.resolution_notes ?? "");
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selected) return;
    setFeedback(null);
    try {
      const updated = await updateStaffTicketStatus(token, selected.id, {
        status: nextStatus,
        remarks: remarks.trim() || undefined,
        is_internal: isInternal,
        resolution_notes: resolutionNotes.trim() || undefined,
      });
      setSelected(updated);
      setRemarks("");
      loadTickets(token, statusFilter);
      setFeedback("Ticket updated.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem("tvk_token");
    window.localStorage.removeItem("tvk_user");
    router.push("/staff/login");
  };

  if (!user) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading...</div>;
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Staff Grievance Desk</h1>
          <p className="text-xs text-slate-600">
            Signed in as {user.full_name} ({user.role})
          </p>
        </div>
        <div className="flex items-center gap-2">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
            >
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Requests ({tickets.length})</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] rounded-lg border border-slate-300 px-2.5 py-1 text-base sm:min-h-[36px] sm:text-xs"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="in_progress">In Progress</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="max-h-[560px] space-y-2 overflow-y-auto">
            {tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openDetail(t.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selected?.id === t.id
                    ? "border-red-700 bg-red-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-red-800">{t.ticket_number}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {t.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t.citizen_name} • {t.citizen_mobile}
                </p>
              </button>
            ))}
            {tickets.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500">No tickets found.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
          {!selected ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Select a ticket from the queue to inspect details, download authorized attachments, or update status.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <p className="text-xs font-bold text-red-800">
                  {selected.ticket_number} • {selected.request_type.toUpperCase()} • Priority: {selected.priority}
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{selected.title}</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Citizen: {selected.citizen_name} ({selected.citizen_mobile})
                  {selected.citizen_address ? ` • ${selected.citizen_address}` : ""}
                </p>
                {(selected.manual_street_name || selected.latitude !== null) && (
                  <p className="mt-1 text-xs text-amber-900">
                    Location: {selected.manual_street_name || "Selected ward/street"}{" "}
                    {selected.latitude !== null && selected.longitude !== null
                      ? `(GPS: ${selected.latitude}, ${selected.longitude})`
                      : ""}
                  </p>
                )}
              </div>

              <p className="whitespace-pre-wrap text-sm text-slate-800">
                {selected.description}
              </p>

              {selected.voice_transcript && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <strong>Voice Transcript:</strong> {selected.voice_transcript}
                </div>
              )}

              {selected.attachments.length > 0 && token && (
                <div>
                  <h3 className="text-xs font-bold text-slate-700">
                    Private Attachments ({selected.attachments.length})
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selected.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() =>
                          downloadPrivateAttachment(
                            token,
                            selected.id,
                            att.id,
                            att.original_filename
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                      >
                        📎 {att.original_filename} ({att.attachment_kind})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleStatusUpdate}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <h3 className="text-xs font-bold text-slate-900">Update Status &amp; Notes</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="acknowledged">Acknowledged</option>
                    <option value="in_progress">In Progress</option>
                    <option value="escalated">Escalated</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    Internal Staff Note (hidden from citizen)
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Status remarks..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Official resolution summary (optional)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <div className="flex items-center justify-between">
                  {feedback && <span className="text-xs font-semibold text-emerald-700">{feedback}</span>}
                  <button
                    type="submit"
                    className="ml-auto rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white hover:bg-red-900"
                  >
                    Save Update
                  </button>
                </div>
              </form>

              <div>
                <h3 className="text-xs font-bold text-slate-700">Audit / Status History</h3>
                <ul className="mt-2 space-y-2 text-xs text-slate-600">
                  {selected.timeline.map((h, i) => (
                    <li key={i} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                      <strong>{h.to_status}</strong> by {h.actor_name || "System"}{" "}
                      {h.is_internal ? "(Internal)" : ""} •{" "}
                      {new Date(h.created_at).toLocaleString()}
                      {h.remarks ? ` — ${h.remarks}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
