"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { PublicListingCategory } from "@/types/classifieds";

export function AdminCategoriesClient() {
  const [items, setItems] = useState<PublicListingCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState("");
  const [label, setLabel] = useState("");
  const [iconKey, setIconKey] = useState("boxes");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/public-categories");
      const json = await res.json();
      setItems(Array.isArray(json.data) ? json.data : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/public-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: id.trim().toLowerCase(),
          label: label.trim(),
          iconKey: iconKey.trim() || "boxes",
          sortOrder: items.length + 1,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Kateqoriya əlavə edilmədi");
      setId("");
      setLabel("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xəta baş verdi");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(catId: string) {
    if (!confirm(`"${catId}" kateqoriyası silinsin?`)) return;
    await fetch(`/api/admin/public-categories?id=${encodeURIComponent(catId)}`, {
      method: "DELETE",
    });
    await load();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950">Kateqoriyalar</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          Ana səhifədə görünən elan kateqoriyalarını idarə edin.
        </p>
      </div>

      <form
        onSubmit={onCreate}
        className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-4"
      >
        <input
          type="text"
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="ID (məs: mebel)"
          required
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-400 focus:outline-none"
        />
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Ad (məs: Mebel)"
          required
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-400 focus:outline-none"
        />
        <input
          type="text"
          value={iconKey}
          onChange={(e) => setIconKey(e.target.value)}
          placeholder="İkon (boxes, truck, home...)"
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Əlavə et
        </button>
        {error ? <p className="text-xs text-red-600 sm:col-span-4">{error}</p> : null}
      </form>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Ad</th>
              <th className="px-4 py-3">İkon</th>
              <th className="px-4 py-3">Sıra</th>
              <th className="px-4 py-3 text-right">Əməliyyat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-zinc-500">
                  Yüklənir...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-zinc-500">
                  Kateqoriya yoxdur.
                </td>
              </tr>
            ) : (
              items.map((cat) => (
                <tr key={cat.id} className="hover:bg-zinc-50/60">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{cat.id}</td>
                  <td className="px-4 py-3 font-medium text-zinc-900">{cat.label}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{cat.iconKey}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500 tabular-nums">{cat.sortOrder}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(cat.id)}
                      className="rounded-md border border-zinc-200 p-1.5 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
