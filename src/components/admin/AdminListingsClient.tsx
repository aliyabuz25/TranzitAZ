"use client";

import { useMemo, useState } from "react";
import { Check, X, Search, Eye } from "lucide-react";

export type AdminListingRow = {
  id: string;
  legacySqliteId: number | null;
  cargoName: string;
  cargoType: string;
  description: string;
  weight: number;
  pickupCity: string;
  deliveryCity: string;
  proposedPrice: number | null;
  contactPhone: string;
  legacyAdminStatus: string;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
};

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

const STATUS_META: Record<string, { label: string; dot: string; text: string; bg: string }> = {
  APPROVED: { label: "Təsdiqlənib", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
  PENDING: { label: "Gözləyir", dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
  REJECTED: { label: "İmtina edilib", dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50" },
};

export function AdminListingsClient({ initialRows }: { initialRows: AdminListingRow[] }) {
  const [rows, setRows] = useState<AdminListingRow[]>(initialRows);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminListingRow | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      ALL: rows.length,
      PENDING: rows.filter((r) => r.legacyAdminStatus === "PENDING").length,
      APPROVED: rows.filter((r) => r.legacyAdminStatus === "APPROVED").length,
      REJECTED: rows.filter((r) => r.legacyAdminStatus === "REJECTED").length,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "ALL" && r.legacyAdminStatus !== filter) return false;
      if (!q) return true;
      return (
        r.cargoName.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q) ||
        r.pickupCity.toLowerCase().includes(q) ||
        r.deliveryCity.toLowerCase().includes(q) ||
        r.contactPhone.toLowerCase().includes(q) ||
        String(r.legacySqliteId ?? r.id).toLowerCase().includes(q)
      );
    });
  }, [rows, query, filter]);

  async function updateStatus(id: string, status: "APPROVED" | "REJECTED") {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/cargo-posts/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Status yenilənmədi");
      setRows((prev) =>
        prev.map((item) => (item.id === id ? { ...item, legacyAdminStatus: status } : item))
      );
      if (selected?.id === id) {
        setSelected((prev) => (prev ? { ...prev, legacyAdminStatus: status } : null));
      }
      setFeedback(status === "APPROVED" ? "Elan təsdiqləndi." : "Elan imtina edildi.");
    } catch {
      setFeedback("Əməliyyat zamanı xəta baş verdi.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">Bütün Elanlar</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Yük elanlarını yoxlayın, təsdiqləyin və ya imtina edin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
          {(["ALL", "PENDING", "APPROVED", "REJECTED"] as StatusFilter[]).map((key) => {
            const labels: Record<StatusFilter, string> = {
              ALL: "Ümumi",
              PENDING: "Gözləyir",
              APPROVED: "Təsdiq",
              REJECTED: "İmtina",
            };
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition-colors ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span>{labels[key]}</span>
                <span className={active ? "text-zinc-300" : "text-zinc-400"}>{counts[key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback ? (
        <div className="rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-700">
          {feedback}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Başlıq, marşrut, istifadəçi və ya ID axtar..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50/50 py-1.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filtered.length} nəticə göstərilir
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">Elan</th>
                <th className="px-4 py-3">İstifadəçi</th>
                <th className="px-4 py-3">Marşrut</th>
                <th className="px-4 py-3">Tarix</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Əməliyyat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-zinc-500">
                    Uyğun elan tapılmadı.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const meta = STATUS_META[row.legacyAdminStatus] ?? {
                    label: row.legacyAdminStatus,
                    dot: "bg-zinc-400",
                    text: "text-zinc-600",
                    bg: "bg-zinc-100",
                  };
                  const busy = busyId === row.id;
                  return (
                    <tr key={row.id} className="hover:bg-zinc-50/60">
                      <td className="px-4 py-3">
                        <div className="font-medium text-zinc-900">{row.cargoName}</div>
                        <div className="text-xs text-zinc-500">
                          {row.cargoType} · {row.weight} ton
                          {row.proposedPrice ? ` · ${row.proposedPrice} AZN` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-zinc-900">{row.ownerName}</div>
                        <div className="text-xs text-zinc-500 tabular-nums">{row.contactPhone}</div>
                      </td>
                      <td className="px-4 py-3 text-zinc-700">
                        {row.pickupCity} → {row.deliveryCity}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                        {new Date(row.createdAt).toLocaleDateString("az-AZ")}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.bg} ${meta.text}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelected(row)}
                            title="Ətraflı"
                            className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {row.legacyAdminStatus !== "APPROVED" ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => updateStatus(row.id, "APPROVED")}
                              title="Təsdiqlə"
                              className="rounded-md border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                          {row.legacyAdminStatus !== "REJECTED" ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => updateStatus(row.id, "REJECTED")}
                              title="İmtina et"
                              className="rounded-md border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Slide-Over */}
      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-zinc-950/25" onClick={() => setSelected(null)} />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-950">{selected.cargoName}</h2>
                <p className="text-xs text-zinc-500">ID: {selected.legacySqliteId ?? selected.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-3.5">
                <div>
                  <p className="text-xs text-zinc-500">Yükləmə</p>
                  <p className="font-medium text-zinc-900">{selected.pickupCity}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Boşaltma</p>
                  <p className="font-medium text-zinc-900">{selected.deliveryCity}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Yük növü</p>
                  <p className="font-medium text-zinc-900">{selected.cargoType}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Çəki</p>
                  <p className="font-medium text-zinc-900">{selected.weight} ton</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Təsvir</p>
                <p className="mt-1 whitespace-pre-wrap text-zinc-700">{selected.description || "—"}</p>
              </div>
              <div className="border-t border-zinc-200 pt-3">
                <p className="text-xs font-medium text-zinc-500">Elan sahibi</p>
                <p className="mt-1 font-medium text-zinc-900">{selected.ownerName}</p>
                <p className="text-xs text-zinc-500">{selected.contactPhone} · {selected.ownerEmail}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-5 py-3">
              <button
                type="button"
                disabled={busyId === selected.id}
                onClick={() => updateStatus(selected.id, "REJECTED")}
                className="rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                İmtina et
              </button>
              <button
                type="button"
                disabled={busyId === selected.id}
                onClick={() => updateStatus(selected.id, "APPROVED")}
                className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Təsdiqlə
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
