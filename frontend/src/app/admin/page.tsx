"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  apiFetch,
  fetchLocalBodies,
  fetchMe,
  fetchWards,
  listStaffTickets,
  type AdminSummaryReport,
  type AuditLogItem,
  type LocalBodyItem,
  type StaffTicketSummary,
  type UserProfile,
  type WardItem,
} from "@/lib/api";

type AdminTab = "tickets" | "users" | "geography" | "reports" | "audit";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [tab, setTab] = useState<AdminTab>("tickets");

  const [tickets, setTickets] = useState<StaffTicketSummary[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [report, setReport] = useState<AdminSummaryReport | null>(null);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [localBodies, setLocalBodies] = useState<LocalBodyItem[]>([]);
  const [wards, setWards] = useState<WardItem[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [assignTicketId, setAssignTicketId] = useState<number | "">("");
  const [assignStaffId, setAssignStaffId] = useState<number | "">("");
  const [assignPriority, setAssignPriority] = useState("normal");

  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviteRole, setInviteRole] = useState<"staff" | "admin">("staff");

  const [streetWardId, setStreetWardId] = useState<number | "">("");
  const [streetNameEn, setStreetNameEn] = useState("");
  const [streetNameTa, setStreetNameTa] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("tvk_token");
    if (!saved) {
      router.push("/staff/login");
      return;
    }
    fetchMe(saved)
      .then((me) => {
        if (me.role !== "admin") {
          router.push("/staff");
          return;
        }
        setToken(saved);
        setAdminUser(me);
      })
      .catch(() => router.push("/staff/login"));
  }, [router]);

  const refreshAll = (tok: string) => {
    listStaffTickets(tok).then(setTickets).catch(() => {});
    apiFetch<UserProfile[]>("/admin/users", {}, tok).then(setUsers).catch(() => {});
    apiFetch<AdminSummaryReport>("/admin/reports/summary", {}, tok).then(setReport).catch(() => {});
    apiFetch<AuditLogItem[]>("/admin/audit-logs", {}, tok).then(setLogs).catch(() => {});
    fetchLocalBodies().then(setLocalBodies).catch(() => {});
    fetchWards().then(setWards).catch(() => {});
  };

  useEffect(() => {
    if (token) refreshAll(token);
  }, [token]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !assignTicketId) return;
    setMsg(null);
    try {
      await apiFetch(
        `/admin/tickets/${assignTicketId}/assign`,
        {
          method: "PATCH",
          body: JSON.stringify({
            assigned_staff_id: assignStaffId ? Number(assignStaffId) : null,
            priority: assignPriority,
          }),
        },
        token
      );
      setMsg("Ticket assigned.");
      refreshAll(token);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Assignment failed.");
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    try {
      await apiFetch(
        "/admin/users/invite",
        {
          method: "POST",
          body: JSON.stringify({
            full_name: inviteName,
            email: inviteEmail,
            password: invitePassword,
            role: inviteRole,
          }),
        },
        token
      );
      setInviteName("");
      setInviteEmail("");
      setInvitePassword("");
      setMsg("Staff account created.");
      refreshAll(token);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Invite failed.");
    }
  };

  const handleCreateStreet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !streetWardId || !streetNameEn.trim()) return;
    setMsg(null);
    try {
      await apiFetch(
        "/admin/locations/streets",
        {
          method: "POST",
          body: JSON.stringify({
            ward_id: Number(streetWardId),
            name_en: streetNameEn.trim(),
            name_ta: streetNameTa.trim() || null,
          }),
        },
        token
      );
      setStreetNameEn("");
      setStreetNameTa("");
      setMsg("Verified street added.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to add street.");
    }
  };

  if (!adminUser) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading...</div>;
  }

  const staffUsers = users.filter((u) => u.role === "staff" || u.role === "admin");

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Constituency Admin Console</h1>
          <p className="text-xs text-slate-600">
            {adminUser.full_name} • Tiruchengode AC-096
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/staff"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            Staff Desk
          </Link>
          {(["tickets", "users", "geography", "reports", "audit"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                tab === t
                  ? "bg-red-800 text-white"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
          {msg}
        </div>
      )}

      {tab === "tickets" && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Assign Ticket &amp; Priority</h2>
          <form onSubmit={handleAssign} className="grid gap-3 sm:grid-cols-4">
            <select
              value={assignTicketId}
              onChange={(e) => setAssignTicketId(e.target.value ? Number(e.target.value) : "")}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Select Ticket</option>
              {tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.ticket_number} — {t.title}
                </option>
              ))}
            </select>
            <select
              value={assignStaffId}
              onChange={(e) => setAssignStaffId(e.target.value ? Number(e.target.value) : "")}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Unassigned</option>
              {staffUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.role})
                </option>
              ))}
            </select>
            <select
              value={assignPriority}
              onChange={(e) => setAssignPriority(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white hover:bg-red-900"
            >
              Assign
            </button>
          </form>
        </section>
      )}

      {tab === "users" && (
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Invite Staff / Admin</h2>
          <form onSubmit={handleInvite} className="grid gap-3 sm:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="password"
              required
              placeholder="Initial Password"
              value={invitePassword}
              onChange={(e) => setInvitePassword(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "staff" | "admin")}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white"
            >
              Create Account
            </button>
          </form>

          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
              >
                <span>
                  <strong>{u.full_name}</strong> ({u.email}) — {u.role}
                </span>
                <span className={u.is_active ? "text-emerald-700" : "text-red-700"}>
                  {u.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "geography" && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">
            Add Verified Street ({localBodies.length} Local Bodies, {wards.length} Wards)
          </h2>
          <form onSubmit={handleCreateStreet} className="grid gap-3 sm:grid-cols-4">
            <select
              value={streetWardId}
              onChange={(e) => setStreetWardId(e.target.value ? Number(e.target.value) : "")}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Select Ward</option>
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  Ward {w.ward_number}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Street Name (English)"
              value={streetNameEn}
              onChange={(e) => setStreetNameEn(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Street Name (Tamil)"
              value={streetNameTa}
              onChange={(e) => setStreetNameTa(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white"
            >
              Add Street
            </button>
          </form>
        </section>
      )}

      {tab === "reports" && report && (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total Requests</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{report.total_tickets}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Location Review Queue</p>
            <p className="mt-1 text-3xl font-bold text-amber-700">{report.needs_location_review}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">By Status</p>
            <pre className="mt-2 text-xs text-slate-700">
              {JSON.stringify(report.by_status, null, 2)}
            </pre>
          </div>
        </section>
      )}

      {tab === "audit" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Recent Audit Logs</h2>
          <div className="space-y-2 text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <span>
                  <strong>{log.action}</strong> • {log.entity_type} #{log.entity_id}
                </span>
                <span className="text-slate-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
