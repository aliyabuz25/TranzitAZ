"use client";

import { useMemo, useState } from "react";
import { Search, ShieldBan, ShieldCheck } from "lucide-react";

export type AdminUserRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  createdAt: string;
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  CARGO_OWNER: "Yük sahibi",
  CARRIER: "Daşıyıcı",
  DRIVER: "Sürücü",
  DISPATCHER: "Dispetçer",
  OPERATOR: "Operator",
};

export function AdminUsersClient({ initialUsers }: { initialUsers: AdminUserRow[] }) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  async function toggleStatus(user: AdminUserRow) {
    const nextStatus = user.status === "BLOCKED" ? "ACTIVE" : "BLOCKED";
    setBusyId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Xəta");
      setUsers((prev) =>
        prev.map((item) => (item.id === user.id ? { ...item, status: nextStatus } : item))
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">İstifadəçilər</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Qeydiyyatdan keçmiş bütün hesabları idarə edin.
          </p>
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 focus:border-zinc-400 focus:outline-none"
        >
          <option value="ALL">Bütün rollar ({users.length})</option>
          <option value="CARGO_OWNER">Yük sahibi</option>
          <option value="CARRIER">Daşıyıcı</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ad, e-poçt və ya telefon axtar..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 py-1.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">{filtered.length} istifadəçi</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">İstifadəçi</th>
                <th className="px-4 py-3">Telefon</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Qeydiyyat</th>
                <th className="px-4 py-3 text-right">Əməliyyat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-zinc-500">
                    İstifadəçi tapılmadı.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">
                        {u.firstName} {u.lastName}
                      </div>
                      <div className="text-xs text-zinc-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-700 tabular-nums">{u.phone}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-medium text-zinc-700">
                        {ROLE_LABELS[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          u.status === "BLOCKED"
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            u.status === "BLOCKED" ? "bg-red-500" : "bg-emerald-500"
                          }`}
                        />
                        {u.status === "BLOCKED" ? "Bloklanıb" : "Aktiv"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString("az-AZ")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== "ADMIN" ? (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => toggleStatus(u)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                            u.status === "BLOCKED"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-zinc-200 bg-white text-zinc-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700"
                          }`}
                        >
                          {u.status === "BLOCKED" ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" /> Aktiv et
                            </>
                          ) : (
                            <>
                              <ShieldBan className="h-3.5 w-3.5" /> Blokla
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
