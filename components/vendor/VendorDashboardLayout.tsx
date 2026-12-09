"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  Boxes,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Store,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import AdminToast from "@/components/admin/AdminToast";
import { useAdminToast } from "@/components/admin/useAdminToast";
import NotificationBell from "@/components/notifications/NotificationBell";

type VendorIdentity = {
  name: string;
  email: string;
  avatarUrl?: string | null;
  storeName: string;
  logoUrl?: string | null;
  brandColor: string;
  status: string;
  statusReason?: string | null;
};

export default function VendorDashboardLayout({
  children,
  identity,
}: {
  children: React.ReactNode;
  identity: VendorIdentity;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast, showToast, dismissToast } = useAdminToast();
  const color = /^#[\da-f]{6}$/i.test(identity.brandColor)
    ? identity.brandColor
    : "#1d4ed8";
  const links = [
    { href: "/vendor/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/vendor/dashboard/products", label: "Products", icon: Boxes },
    { href: "/vendor/dashboard/inventory", label: "Inventory", icon: Package },
    { href: "/vendor/dashboard/settings", label: "Settings", icon: Settings },
  ];
  const titles: Record<string, string> = {
    "/vendor/dashboard": "Overview",
    "/vendor/dashboard/products": "Products",
    "/vendor/dashboard/inventory": "Inventory",
    "/vendor/dashboard/settings": "Settings",
  };

  useEffect(() => {
    const receiveToast = (event: Event) => {
      const detail = (
        event as CustomEvent<{ type?: "success" | "error"; message?: string }>
      ).detail;
      if (detail?.message) showToast(detail.type || "success", detail.message);
    };
    window.addEventListener("techware:admin-toast", receiveToast);
    return () =>
      window.removeEventListener("techware:admin-toast", receiveToast);
  }, [showToast]);

  async function logout() {
    setBusy(true);
    const { error } = await createClient().auth.signOut({ scope: "local" });
    setBusy(false);
    if (error) {
      showToast("error", error.message || "Could not sign out.");
      return;
    }
    setConfirmLogout(false);
    router.replace("/?signed_out=1");
    router.refresh();
  }

  return (
    <div
      className="min-h-screen bg-[#f4f7fb] text-[#17243d]"
      style={{ "--vendor-brand": color } as CSSProperties}
    >
      {mobileOpen && (
        <button
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col px-4 py-6 text-white transition-transform lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ backgroundColor: "#0b1b3f" }}
      >
        <div className="flex min-w-0 items-center gap-3 px-2">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/10"
            style={{ border: `1px solid ${color}` }}
          >
            {identity.logoUrl ? (
              <img
                src={identity.logoUrl}
                alt={`${identity.storeName} logo`}
                className="h-full w-full object-contain"
              />
            ) : (
              <Store size={19} style={{ color }} />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-black">{identity.storeName}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[.16em] text-white/50">
              Vendor
            </p>
          </div>
          <button
            className="ml-auto lg:hidden"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-white/40">
          Workspace
        </p>
        <nav className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/vendor/dashboard"
                ? pathname === href
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${active ? "text-white" : "text-blue-100/70 hover:bg-white/5"}`}
                style={active ? { backgroundColor: color } : undefined}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.06] p-4 text-xs leading-5 text-blue-100/65">
          Manage your storefront, product listings, and inventory.
        </div>
      </aside>
      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-100 bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-500 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">
                  {identity.storeName} / Vendor
                </p>
                <h1 className="text-base font-extrabold text-[#0b1b3f]">
                  {titles[pathname] || "Vendor workspace"}
                </h1>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <div className="relative">
              <button
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50"
              >
                <span
                  className="grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-blue-50 text-xs font-black"
                  style={{ color }}
                >
                  {identity.avatarUrl ? (
                    <img
                      src={identity.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (identity.name || identity.storeName || "V")
                      .slice(0, 1)
                      .toUpperCase()
                  )}
                </span>
                <span className="hidden text-left sm:block">
                  <b className="block max-w-[180px] truncate text-xs text-slate-700">
                    {identity.name || identity.storeName}
                  </b>
                  <small className="text-[10px] text-slate-400">Vendor</small>
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-100 bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {identity.name || identity.storeName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {identity.email}
                    </p>
                    <span
                      className="mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold text-white"
                      style={{ backgroundColor: color }}
                    >
                      VENDOR
                    </span>
                  </div>
                  <Link
                    role="menuitem"
                    href="/account"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Switch to customer dashboard
                  </Link>
                  <Link
                    role="menuitem"
                    href="/vendor/dashboard/settings"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Settings
                  </Link>
                  <button
                    role="menuitem"
                    disabled={busy}
                    onClick={() => setConfirmLogout(true)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <LogOut size={15} />
                    {busy ? "Signing out…" : "Log out"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-9">
          {identity.status === "suspended" && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <b>Your store is suspended.</b> Product selling and publishing are
              disabled.{" "}
              {identity.statusReason && (
                <span className="mt-1 block">
                  Techware’s note: {identity.statusReason}
                </span>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        title="Log out of your vendor account?"
        message="You’ll be signed out of your vendor dashboard and returned to vendor sign in."
        confirmLabel="Yes, log out"
        loadingLabel="Signing out…"
        loading={busy}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => void logout()}
      />
      <AdminToast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
