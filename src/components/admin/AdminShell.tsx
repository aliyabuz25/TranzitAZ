"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Layers,
  Users,
  Tags,
  Truck,
  FileText,
  Search,
  MessageCircle,
  PanelBottom,
  SlidersHorizontal,
  DatabaseBackup,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
  exact?: boolean;
};

const MANAGEMENT_NAV: NavItem[] = [
  { href: "/admin", label: "Bütün Elanlar", icon: Layers, exact: true },
  { href: "/admin/users", label: "İstifadəçilər", icon: Users },
  { href: "/admin/categories", label: "Kateqoriyalar", icon: Tags },
  { href: "/admin/vehicles", label: "Avtomobil Onayları", icon: Truck },
];

const SETTINGS_NAV: NavItem[] = [
  { href: "/admin/page-content", label: "Səhifə Məzmunu", icon: FileText },
  { href: "/admin/seo", label: "SEO Ayarları", icon: Search },
  { href: "/dashboard/whatsapp", label: "WhatsApp Ayarları", icon: MessageCircle, external: true },
  { href: "/dashboard/footer-ayarlari", label: "Footer Ayarları", icon: PanelBottom, external: true },
  { href: "/dashboard/filter-ayarlari", label: "Filter Ayarları", icon: SlidersHorizontal, external: true },
  { href: "/dashboard/backup", label: "Backup", icon: DatabaseBackup, external: true },
];

export function AdminShell({
  userEmail,
  userInitial,
  children,
}: {
  userEmail: string;
  userInitial: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = !item.external && isActive(item);
    const classes = `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
      active
        ? "bg-zinc-900 text-white"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
    }`;

    if (item.external) {
      return (
        <a
          key={item.href}
          href={item.href}
          className={classes}
          onClick={() => setMobileOpen(false)}
        >
          <Icon className="h-4 w-4 shrink-0 text-zinc-400" />
          <span className="truncate">{item.label}</span>
        </a>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={classes}
        onClick={() => setMobileOpen(false)}
      >
        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-zinc-400"}`} />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-zinc-200">
      <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4">
        <Link href="/admin" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-topbar.png"
            alt="Tranzit.AZ"
            className="h-7 w-auto object-contain"
          />
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600">
            Admin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 lg:hidden"
          aria-label="Menyunu bağla"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            İdarəetmə
          </p>
          <div className="space-y-0.5">{MANAGEMENT_NAV.map(renderLink)}</div>
        </div>

        <div>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Ayarlar
          </p>
          <div className="space-y-0.5">{SETTINGS_NAV.map(renderLink)}</div>
        </div>

        <div className="border-t border-zinc-200 pt-3">
          <a
            href="https://tranzit.az"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-zinc-400" />
            <span>Sayta qayıt</span>
          </a>
        </div>
      </nav>

      <div className="border-t border-zinc-200 p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white">
            {userInitial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-zinc-900">{userEmail}</p>
            <p className="text-[11px] text-zinc-500">Administrator</p>
          </div>
          <a
            href="/dashboard/logout"
            title="Çıxış et"
            className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50 lg:hidden"
              aria-label="Menyunu aç"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-zinc-500">
              Tranzit.AZ İdarəetmə
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/dashboard/backup"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950"
            >
              <DatabaseBackup className="h-3.5 w-3.5 text-zinc-500" />
              <span>Backup</span>
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
