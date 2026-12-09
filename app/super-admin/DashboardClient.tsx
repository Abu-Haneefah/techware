"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bell,
  Boxes,
  Check,
  ChevronDown,
  CircleDollarSign,
  Database,
  Eye,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  PackageCheck,
  Search,
  ShieldCheck,
  Store,
  Users,
  X,
  Star,
  RefreshCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import TechwareLoader from "@/components/admin/TechwareLoader";
import NotificationBell from "@/components/notifications/NotificationBell";
import AdminToast from "@/components/admin/AdminToast";
import { useAdminToast } from "@/components/admin/useAdminToast";
import CustomSelect from "@/components/ui/CustomSelect";
import CategoryCollectionManager from "./CategoryCollectionManager";
import VendorReviewPanel from "./VendorReviewPanel";

type Section =
  | "overview"
  | "categories"
  | "models"
  | "uploads"
  | "orders"
  | "products"
  | "vendors"
  | "customers"
  | "quality"
  | "settings";
type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  created_at: string;
  phone: string | null;
  gender: string | null;
  avatar_url: string | null;
};
type Vendor = {
  id: string;
  profile_id: string;
  store_name: string;
  slug: string;
  status: string;
  created_at: string;
  whatsapp_phone: string | null;
  logo_url?: string | null;
  brand_color?: string | null;
  tagline?: string | null;
  rejection_reason: string | null;
  vendor_companies:
    | { company_name: string; city: string; state: string }[]
    | { company_name: string; city: string; state: string }
    | null;
};
type Product = {
  id: string;
  vendor_id: string | null;
  model_3d_path: string | null;
  title: string;
  slug: string;
  price: number;
  stock_quantity: number;
  status: string;
  condition: string;
  custom_condition?: string | null;
  average_rating: number;
  review_count: number;
  created_at: string;
  rejection_reason: string | null;
  brands: { name: string } | { name: string }[] | null;
  vendors: { store_name: string } | { store_name: string }[] | null;
  categories: { name: string } | { name: string }[] | null;
};
type Order = {
  id: string;
  user_id: string;
  status: string;
  payment_status: string;
  payment_provider: string | null;
  payment_reference: string | null;
  subtotal: number;
  total: number;
  created_at: string;
  delivery_address: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    city?: string;
    state?: string;
  };
};
type OrderItem = {
  id: string;
  order_id: string;
  vendor_id: string | null;
  quantity: number;
  status: string;
  unit_price_snapshot: number;
};
type DashboardData = {
  profiles: Profile[];
  vendors: Vendor[];
  products: Product[];
  orders: Order[];
  items: OrderItem[];
  counts: {
    customers: number;
    vendors: number;
    products: number;
    orders: number;
    modelProducts: number;
  };
};

const emptyData: DashboardData = {
  profiles: [],
  vendors: [],
  products: [],
  orders: [],
  items: [],
  counts: {
    customers: 0,
    vendors: 0,
    products: 0,
    orders: 0,
    modelProducts: 0,
  },
};
const navItems: { id: Section; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Boxes },
  { id: "categories", label: "Categories & Collections", icon: Database },
  { id: "vendors", label: "Vendors", icon: Store },
  { id: "customers", label: "Customers", icon: Users },
  { id: "settings", label: "Settings", icon: Database },
];

const formatNaira = (kobo: number) =>
  `₦${(Number(kobo || 0) / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
const shortDate = (date: string) =>
  new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const cap = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
const firstRelated = <T,>(relation: T | T[] | null | undefined): T | null =>
  Array.isArray(relation) ? (relation[0] ?? null) : (relation ?? null);

async function fetchDashboardData(
  supabase: ReturnType<typeof createClient>,
): Promise<DashboardData> {
  const [
    profiles,
    vendors,
    products,
    orders,
    items,
    customerCount,
    vendorCount,
    productCount,
    orderCount,
    modelProductCount,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at, phone, gender, avatar_url")
      .neq("role", "super_admin")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("vendors")
      .select(
        "id, profile_id, store_name, slug, status, created_at, whatsapp_phone, logo_url, brand_color, tagline, rejection_reason, vendor_companies(company_name, city, state)",
      )
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("products")
      .select(
        "id, vendor_id, model_3d_path, title, slug, price, stock_quantity, status, condition, custom_condition, average_rating, review_count, created_at, rejection_reason, brands(name), vendors(store_name), categories(name)",
      )
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("orders")
      .select(
        "id, user_id, status, payment_status, payment_provider, payment_reference, subtotal, total, created_at, delivery_address",
      )
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("order_items")
      .select("id, order_id, vendor_id, quantity, status, unit_price_snapshot")
      .limit(2000),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "customer"),
    supabase.from("vendors").select("id", { count: "exact", head: true }),
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .not("model_3d_path", "is", null),
  ]);
  const failed = [
    profiles,
    vendors,
    products,
    orders,
    items,
    customerCount,
    vendorCount,
    productCount,
    orderCount,
    modelProductCount,
  ].find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  return {
    profiles: (profiles.data || []) as Profile[],
    vendors: (vendors.data || []) as Vendor[],
    products: (products.data || []) as Product[],
    orders: (orders.data || []) as Order[],
    items: (items.data || []) as OrderItem[],
    counts: {
      customers: customerCount.count || 0,
      vendors: vendorCount.count || 0,
      products: productCount.count || 0,
      orders: orderCount.count || 0,
      modelProducts: modelProductCount.count || 0,
    },
  };
}

function StatusPill({ value }: { value: string }) {
  const tone =
    value === "approved" || value === "delivered" || value === "paid"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
      : value === "rejected" || value === "suspended" || value === "cancelled" || value === "failed"
        ? "bg-rose-50 text-rose-700 ring-rose-100"
        : value === "processing" || value === "shipped" || value === "confirmed"
          ? "bg-blue-50 text-blue-700 ring-blue-100"
          : "bg-amber-50 text-amber-700 ring-amber-100";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ring-1 ring-inset ${tone}`}
    >
      {cap(value)}
    </span>
  );
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tint = "blue",
}: {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
  tint?: string;
}) {
  const palettes: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-black tracking-tight text-[#0b1b3f]">
            {value}
          </p>
        </div>
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ${palettes[tint] || palettes.blue}`}
        >
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">{note}</p>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const { toast, showToast, dismissToast } = useAdminToast();
  const [section, setSection] = useState<Section>(() => {
    const requested = searchParams.get("section");
    return requested &&
      ["categories", "vendors", "customers", "settings"].includes(requested)
      ? (requested as Section)
      : "overview";
  });
  const [data, setData] = useState<DashboardData>(emptyData);
  const [adminName, setAdminName] = useState("Super Admin");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminAvatarUrl, setAdminAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState<Profile | null>(null);
  const [reviewingVendor, setReviewingVendor] = useState<Vendor | null>(null);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem("techware-admin-low-stock-threshold"));
    if (Number.isInteger(saved) && saved >= 1 && saved <= 100) setLowStockThreshold(saved);
  }, []);

  const loadData = useCallback(async () => {
    try {
      setData(await fetchDashboardData(supabase));
      return true;
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not load dashboard data.",
      );
      return false;
    }
  }, [showToast, supabase]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/super-admin/login");
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, avatar_url, role, is_active")
        .eq("id", user.id)
        .single();
      if (
        profileError ||
        profile?.role !== "super_admin" ||
        !profile.is_active
      ) {
        await supabase.auth.signOut();
        router.replace("/super-admin/login");
        return;
      }
      if (!active) return;
      setAdminName(profile.full_name || user.email || "Super Admin");
      setAdminEmail(user.email || "");
      setAdminAvatarUrl(profile.avatar_url || null);
      await loadData();
      if (active) setLoading(false);
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [loadData, router, supabase]);

  useEffect(() => {
    const updateAdminProfile = (event: Event) => {
      const detail = (
        event as CustomEvent<{ full_name: string; avatar_url: string | null }>
      ).detail;
      setAdminName(detail.full_name || "Super Admin");
      setAdminAvatarUrl(detail.avatar_url || null);
    };
    window.addEventListener(
      "techware:admin-profile-updated",
      updateAdminProfile,
    );
    return () =>
      window.removeEventListener(
        "techware:admin-profile-updated",
        updateAdminProfile,
      );
  }, []);

  useEffect(() => {
    const requested = searchParams.get("section");
    if (
      requested &&
      ["categories", "vendors", "customers", "settings"].includes(requested)
    ) {
      setSection(requested as Section);
    } else if (!requested) {
      setSection("overview");
    }
  }, [searchParams]);

  useEffect(() => {
    if (
      window.sessionStorage.getItem("techware-admin-auth-toast") === "signed_in"
    ) {
      window.sessionStorage.removeItem("techware-admin-auth-toast");
      showToast(
        "success",
        "You have successfully signed in",
      );
    }
  }, [showToast]);

  const runAdminAction = async (
    id: string,
    task: () => PromiseLike<{ error: { message: string } | null }>,
    success: string,
  ) => {
    setBusyId(id);
    const { error: actionError } = await task();
    if (actionError) showToast("error", actionError.message);
    else {
      showToast("success", success);
      await loadData();
    }
    setBusyId("");
    return !actionError;
  };

  async function refreshDashboard() {
    if (await loadData()) showToast("success", "Dashboard refreshed.");
  }

  const approveProduct = (product: Product, status: "approved" | "rejected") =>
    runAdminAction(
      product.id,
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        return supabase
          .from("products")
          .update({
            status,
            approved_by: status === "approved" ? user?.id || null : null,
            approved_at:
              status === "approved" ? new Date().toISOString() : null,
          })
          .eq("id", product.id);
      },
      `Product ${status}.`,
    );
  const updateVendor = async (vendor: Vendor, status: "approved" | "rejected" | "suspended", rejectionReason = "") => {
    const updated = await runAdminAction(
      vendor.id,
      () => supabase.rpc("review_vendor_application", {
        p_vendor_id: vendor.id,
        p_status: status,
        p_rejection_reason: status === "rejected" ? rejectionReason : null,
        p_review_reason: status === "suspended" ? rejectionReason : null,
      }),
      `Vendor ${status === "approved" ? "approved" : status === "rejected" ? "rejected" : "suspended"}.`,
    );
    if (!updated) return false;
    try {
      const response = await fetch(`/api/super-admin/vendors/${vendor.id}/status-email`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status, reason: rejectionReason }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        showToast("error", `Vendor status updated, but the email was not sent${payload?.error ? `: ${payload.error}` : "."}`);
      }
    } catch {
      showToast("error", "Vendor status updated, but the email could not be sent.");
    }
    return true;
  };
  const updateOrderStatus = (orderId: string, status: string) =>
    runAdminAction(
      orderId,
      async () => {
        const orderResult = await supabase
          .from("orders")
          .update({ status })
          .eq("id", orderId);
        if (orderResult.error) return orderResult;
        return supabase
          .from("order_items")
          .update({ status })
          .eq("order_id", orderId);
      },
      "Order and item statuses updated.",
    );

  const metrics = useMemo(() => {
    const pendingProducts = data.products.filter(
      (row) => row.status === "pending",
    ).length;
    const pendingVendors = data.vendors.filter(
      (row) => row.status === "pending",
    ).length;
    const paidOrders = data.orders.filter(
      (row) => row.payment_status === "paid",
    );
    const revenue = paidOrders.reduce(
      (sum, row) => sum + Number(row.total || 0),
      0,
    );
    const pendingOrders = data.orders.filter(
      (row) => row.status === "pending",
    ).length;
    const returnedItems = data.items
      .filter((row) => row.status === "returned")
      .reduce((sum, row) => sum + row.quantity, 0);
    const deliveredOrders = data.orders.filter(
      (row) => row.status === "delivered",
    ).length;
    return {
      customers: data.counts.customers,
      vendorCount: data.counts.vendors,
      productCount: data.counts.products,
      orderCount: data.counts.orders,
      pendingProducts,
      pendingVendors,
      revenue,
      pendingOrders,
      returnedItems,
      deliveredOrders,
    };
  }, [data]);

  const weekBars = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      const dayOrders = data.orders.filter(
        (order) =>
          new Date(order.created_at).toDateString() === date.toDateString(),
      );
      const amount = dayOrders
        .filter((order) => order.payment_status === "paid")
        .reduce((sum, order) => sum + Number(order.total || 0), 0);
      return {
        label: date.toLocaleDateString("en-NG", { weekday: "short" }),
        amount,
        orders: dayOrders.length,
      };
    });
    const peak = Math.max(1, ...days.map((day) => day.amount));
    return days.map((day) => ({
      ...day,
      height: Math.max(
        day.orders ? 12 : 4,
        Math.round((day.amount / peak) * 100),
      ),
    }));
  }, [data.orders]);

  const vendorMetrics = useMemo(
    () =>
      data.vendors.map((vendor) => {
        const vendorProducts = data.products.filter(
          (product) => product.vendor_id === vendor.id,
        );
        const itemRows = data.items.filter(
          (item) => item.vendor_id === vendor.id,
        );
        const sold = itemRows
          .filter((item) =>
            ["confirmed", "processing", "shipped", "delivered"].includes(
              item.status,
            ),
          )
          .reduce((sum, item) => sum + item.quantity, 0);
        const returned = itemRows
          .filter((item) => item.status === "returned")
          .reduce((sum, item) => sum + item.quantity, 0);
        const reviewCount = vendorProducts.reduce(
          (sum, product) => sum + Number(product.review_count || 0),
          0,
        );
        const rating = reviewCount
          ? vendorProducts.reduce(
              (sum, product) =>
                sum +
                Number(product.average_rating || 0) *
                  Number(product.review_count || 0),
              0,
            ) / reviewCount
          : 0;
        const returnRate =
          sold + returned > 0 ? (returned / (sold + returned)) * 100 : 0;
        return { vendor, vendorProducts, sold, returned, returnRate, rating };
      }),
    [data],
  );

  const filteredProducts = data.products.filter((row) =>
    `${row.title} ${firstRelated(row.brands)?.name || ""} ${row.status}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const filteredVendors = data.vendors.filter((row) =>
    `${row.store_name} ${row.status} ${row.whatsapp_phone || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const filteredOrders = data.orders.filter((row) =>
    `${row.payment_reference || ""} ${row.status} ${row.payment_status} ${row.delivery_address?.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const filteredCustomers = data.profiles.filter(
    (row) =>
      row.role === "customer" &&
      `${row.full_name || ""} ${row.email}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const linkedModelProducts = data.products.filter((product) =>
    Boolean(product.model_3d_path),
  );
  const modelUploads = linkedModelProducts.filter(
    (product) => product.status === "pending",
  );

  async function signOut() {
    setIsSigningOut(true);
    try {
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) throw signOutError;
      window.sessionStorage.setItem("techware-admin-auth-toast", "signed_out");
      router.replace("/super-admin/login");
      router.refresh();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error
          ? err.message
          : "Could not sign out. Please try again.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  const greetingName = adminName.split(" ")[0];
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-[#17243d]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-[#0b1b3f] px-4 pb-5 pt-6 text-white transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-3 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1d4ed8]">
            <ShieldCheck size={21} />
          </span>
          <div>
            <p className="font-black tracking-[.12em]">TECHWARE</p>
            <p className="mt-0.5 text-[10px] text-blue-200/60">SUPER ADMIN</p>
          </div>
          <button
            className="ml-auto rounded-lg p-2 text-blue-100 lg:hidden"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-blue-200/40">
          Workspace
        </p>
        <nav className="space-y-1">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                if (id === "products") {
                  router.push("/super-admin/products");
                } else setSection(id);
                setMobileNav(false);
                setSearch("");
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${section === id ? "bg-[#1d4ed8] text-white shadow-lg shadow-blue-950/25" : "text-blue-100/70 hover:bg-white/5 hover:text-white"}`}
            >
              <Icon size={18} />
              {label}
              {id === "products" && metrics.pendingProducts > 0 && (
                <span className="ml-auto rounded-md bg-white/15 px-1.5 py-0.5 text-[10px]">
                  {metrics.pendingProducts}
                </span>
              )}
              {id === "vendors" && metrics.pendingVendors > 0 && (
                <span className="ml-auto rounded-md bg-white/15 px-1.5 py-0.5 text-[10px]">
                  {metrics.pendingVendors}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.06] p-4">
          <div className="flex items-center gap-2 text-emerald-300">
            <Activity size={15} />
            <span className="text-xs font-bold">Marketplace is live</span>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-blue-100/45">
            Marketplace activity and product data stay up to date.
          </p>
        </div>
      </aside>
      {mobileNav && (
        <button
          onClick={() => setMobileNav(false)}
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          aria-label="Close navigation"
        />
      )}

      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-100 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileNav(true)}
              className="rounded-lg p-2 text-slate-500 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">
                Techware / Admin
              </p>
              <h1 className="mt-0.5 truncate text-base font-extrabold text-[#0b1b3f]">
                {navItems.find((item) => item.id === section)?.label ||
                  "Overview"}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => void refreshDashboard()}
              aria-label="Refresh dashboard"
              className="grid h-9 w-9 place-items-center rounded-xl border border-slate-100 text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw size={16} />
            </button>
            <NotificationBell />
            <span className="hidden h-8 w-px bg-slate-100 sm:block" />
            <div className="relative">
              <button
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50"
              >
                <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-blue-50 text-xs font-black text-[#1d4ed8]">
                  {adminAvatarUrl ? (
                    <img
                      src={adminAvatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    greetingName.slice(0, 1).toUpperCase()
                  )}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-bold text-slate-700">
                    {adminName}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Super Admin
                  </span>
                </span>
                <ChevronDown className="text-slate-400" size={14} />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-100 bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-sm font-bold text-slate-800">
                      {adminName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {adminEmail}
                    </p>
                    <span className="mt-2 inline-flex rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">
                      SUPER ADMIN
                    </span>
                  </div>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      router.push("/super-admin/profile");
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Profile
                  </button>
                  <button
                    role="menuitem"
                    disabled={isSigningOut}
                    onClick={() => setConfirmLogout(true)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <LogOut size={15} />
                    {isSigningOut ? "Signing out…" : "Log out"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400">
                {new Date().toLocaleDateString("en-NG", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-[#0b1b3f]">
                {section === "overview"
                  ? `Good day, ${greetingName}`
                  : navItems.find((item) => item.id === section)?.label}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {section === "overview"
                  ? "Here’s what’s happening across your marketplace today."
                  : `Review and manage ${section} across the Techware marketplace.`}
              </p>
            </div>
            {section !== "overview" && (
              <label className="flex h-10 min-w-[230px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-400">
                <Search size={15} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${section}...`}
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </label>
            )}
          </div>
          {loading ? (
            <TechwareLoader
              title="Opening your admin workspace"
              message="Loading live products and dashboard data…"
            />
          ) : (
            <>
              {section === "overview" && (
                <>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      label="Total customers"
                      value={metrics.customers.toLocaleString()}
                      note="Registered marketplace customers"
                      icon={Users}
                      tint="blue"
                    />
                    <StatCard
                      label="Total vendors"
                      value={metrics.vendorCount.toLocaleString()}
                      note={`${metrics.pendingVendors} applications need review`}
                      icon={Store}
                      tint="violet"
                    />
                    <StatCard
                      label="Products listed"
                      value={metrics.productCount.toLocaleString()}
                      note={`${data.products.filter((row) => row.status === "approved").length} published · ${data.products.filter((row) => row.status === "draft").length} draft`}
                      icon={Boxes}
                      tint="amber"
                    />
                    <StatCard
                      label="Paid revenue"
                      value={formatNaira(metrics.revenue)}
                      note="Orders marked paid after WhatsApp confirmation"
                      icon={CircleDollarSign}
                      tint="green"
                    />
                  </div>

                  <div className="mt-5 grid gap-5 xl:grid-cols-3">
                    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        Products per category
                      </h3>
                      <div className="mt-3 space-y-2">
                        {Object.entries(
                          data.products.reduce<Record<string, number>>(
                            (counts, product) => {
                              const name =
                                firstRelated(product.categories)?.name ||
                                "Uncategorized";
                              counts[name] = (counts[name] || 0) + 1;
                              return counts;
                            },
                            {},
                          ),
                        ).map(([name, count]) => (
                          <div
                            key={name}
                            className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                          >
                            <span className="text-slate-600">{name}</span>
                            <b className="text-[#0b1b3f]">{count}</b>
                          </div>
                        ))}
                        {data.products.length === 0 && (
                          <p className="text-xs text-slate-400">
                            No products found.
                          </p>
                        )}
                      </div>
                    </section>
                    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        Low stock · {lowStockThreshold} or less
                      </h3>
                      <div className="mt-3 space-y-2">
                        {data.products
                          .filter((p) => p.stock_quantity <= lowStockThreshold)
                          .slice(0, 6)
                          .map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2 text-xs"
                            >
                              <span className="truncate font-semibold text-slate-700">
                                {p.title}
                              </span>
                              <b className="shrink-0 text-amber-800">
                                {p.stock_quantity} left
                              </b>
                            </div>
                          ))}
                        {data.products.filter((p) => p.stock_quantity <= lowStockThreshold)
                          .length === 0 && (
                          <p className="text-xs text-slate-400">
                            No low stock products.
                          </p>
                        )}
                      </div>
                    </section>
                    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        Recently added products
                      </h3>
                      <div className="mt-3 space-y-2">
                        {data.products.slice(0, 5).map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                          >
                            <span className="truncate font-semibold text-slate-700">
                              {p.title}
                            </span>
                            <StatusPill value={p.status} />
                          </div>
                        ))}
                        {data.products.length === 0 && (
                          <p className="text-xs text-slate-400">
                            No products found.
                          </p>
                        )}
                      </div>
                    </section>
                  </div>

                  <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
                    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)] sm:p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-extrabold text-[#0b1b3f]">
                            Sales overview
                          </h3>
                          <p className="mt-1 text-xs text-slate-400">
                            Last 7 days · paid orders
                          </p>
                        </div>
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700">
                          {metrics.deliveredOrders} delivered
                        </span>
                      </div>
                      <div className="mt-7 grid h-[190px] grid-cols-7 items-end gap-3 border-b border-slate-100 px-1">
                        {weekBars.map((day, index) => (
                          <div
                            key={day.label + index}
                            className="flex h-full flex-col items-center justify-end gap-2"
                          >
                            <div className="flex h-[150px] w-full items-end">
                              <div
                                title={`${day.orders} orders · ${formatNaira(day.amount)}`}
                                className={`w-full rounded-t-lg transition-all ${index === weekBars.length - 1 ? "bg-[#1d4ed8]" : "bg-blue-100 hover:bg-blue-200"}`}
                                style={{ height: `${day.height}%` }}
                              />
                            </div>
                            <span className="pb-2 text-[10px] font-semibold text-slate-400">
                              {day.label}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />{" "}
                        Paid sales value{" "}
                        <span className="ml-auto">
                          {metrics.orderCount} orders total
                        </span>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)] sm:p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-extrabold text-[#0b1b3f]">
                            Needs your attention
                          </h3>
                          <p className="mt-1 text-xs text-slate-400">
                            Items waiting for admin action
                          </p>
                        </div>
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
                          <Bell size={17} />
                        </span>
                      </div>
                      <div className="mt-4 space-y-2.5">
                        <button
                          onClick={() => setSection("products")}
                          className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:bg-slate-50"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 text-blue-700">
                            <Boxes size={16} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-slate-700">
                              Product approvals
                            </span>
                            <span className="mt-1 block text-[10px] text-slate-400">
                              Review vendor listings
                            </span>
                          </span>
                          <b className="text-lg text-[#0b1b3f]">
                            {metrics.pendingProducts}
                          </b>
                          <ArrowUpRight size={14} className="text-slate-300" />
                        </button>
                        <button
                          onClick={() => setSection("vendors")}
                          className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:bg-slate-50"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-50 text-violet-700">
                            <Store size={16} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-slate-700">
                              Vendor applications
                            </span>
                            <span className="mt-1 block text-[10px] text-slate-400">
                              Verify new marketplace sellers
                            </span>
                          </span>
                          <b className="text-lg text-[#0b1b3f]">
                            {metrics.pendingVendors}
                          </b>
                          <ArrowUpRight size={14} className="text-slate-300" />
                        </button>
                        <button
                          onClick={() => setSection("orders")}
                          className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:bg-slate-50"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                            <MessageCircle size={16} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-slate-700">
                              WhatsApp orders
                            </span>
                            <span className="mt-1 block text-[10px] text-slate-400">
                              Payment pending vendor confirmation
                            </span>
                          </span>
                          <b className="text-lg text-[#0b1b3f]">
                            {metrics.pendingOrders}
                          </b>
                          <ArrowUpRight size={14} className="text-slate-300" />
                        </button>
                      </div>
                    </section>
                  </div>

                  <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
                    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div>
                          <h3 className="font-extrabold text-[#0b1b3f]">
                            Recent orders
                          </h3>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Latest activity from customers
                          </p>
                        </div>
                        <button
                          onClick={() => setSection("orders")}
                          className="text-xs font-bold text-[#1d4ed8] hover:underline"
                        >
                          View all
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[610px] text-left text-xs">
                          <thead className="bg-slate-50/70 text-[10px] uppercase tracking-wider text-slate-400">
                            <tr>
                              <th className="px-5 py-3">Order</th>
                              <th className="px-4 py-3">Customer</th>
                              <th className="px-4 py-3">Amount</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-5 py-3">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.orders.slice(0, 5).map((order) => (
                              <tr
                                key={order.id}
                                className="border-t border-slate-50"
                              >
                                <td className="px-5 py-3.5 font-bold text-[#0b1b3f]">
                                  {order.payment_reference ||
                                    order.id.slice(0, 8).toUpperCase()}
                                </td>
                                <td className="px-4 py-3.5 text-slate-500">
                                  {order.delivery_address?.email || "Customer"}
                                </td>
                                <td className="px-4 py-3.5 font-bold text-slate-700">
                                  {formatNaira(order.total)}
                                </td>
                                <td className="px-4 py-3.5">
                                  <StatusPill value={order.payment_status} />
                                </td>
                                <td className="px-5 py-3.5 text-slate-400">
                                  {shortDate(order.created_at)}
                                </td>
                              </tr>
                            ))}
                            {data.orders.length === 0 && (
                              <tr>
                                <td
                                  colSpan={5}
                                  className="px-5 py-8 text-center text-slate-400"
                                >
                                  No orders have been placed yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </section>
                    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        Marketplace health
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Current operations snapshot
                      </p>
                      <div className="mt-5 space-y-4">
                        {[
                          {
                            label: "Approved products",
                            value: data.products.filter(
                              (row) => row.status === "approved",
                            ).length,
                            total: metrics.productCount,
                            color: "bg-blue-600",
                          },
                          {
                            label: "Approved vendors",
                            value: data.vendors.filter(
                              (row) => row.status === "approved",
                            ).length,
                            total: metrics.vendorCount,
                            color: "bg-emerald-500",
                          },
                          {
                            label: "Returned items",
                            value: metrics.returnedItems,
                            total: Math.max(
                              1,
                              data.items.reduce(
                                (sum, item) => sum + item.quantity,
                                0,
                              ),
                            ),
                            color: "bg-amber-500",
                          },
                        ].map((row) => (
                          <div key={row.label}>
                            <div className="mb-2 flex justify-between text-xs">
                              <span className="font-semibold text-slate-600">
                                {row.label}
                              </span>
                              <span className="font-bold text-[#0b1b3f]">
                                {row.value}
                                <span className="font-medium text-slate-400">
                                  {" "}
                                  / {row.total}
                                </span>
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${row.color}`}
                                style={{
                                  width: `${Math.min(100, Math.round((row.value / row.total) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-5 rounded-xl bg-[#f4f7fb] p-3.5">
                        <p className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <PackageCheck size={15} className="text-[#1d4ed8]" />{" "}
                          Order totals update after vendor payment confirmation
                        </p>
                        <p className="mt-1 text-[10px] leading-4 text-slate-500">
                          Mark orders as paid in the Orders section when vendors
                          confirm payment through WhatsApp.
                        </p>
                      </div>
                    </section>
                  </div>
                </>
              )}

              {section === "models" && (
                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div>
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        3D model pipeline
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Products with a model path in the live catalog
                      </p>
                    </div>
                    <a
                      href="/dev/models"
                      className="rounded-lg bg-[#1d4ed8] px-3 py-2 text-xs font-bold text-white"
                    >
                      Open model viewer
                    </a>
                  </div>
                  <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
                    {linkedModelProducts.map((model) => (
                      <article
                        key={model.id}
                        className="rounded-xl border border-slate-100 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#0b1b3f]">
                              {model.title}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-slate-400">
                              {model.model_3d_path}
                            </p>
                          </div>
                          <StatusPill value={model.status} />
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-[10px]">
                          <div className="rounded-lg bg-slate-50 p-2">
                            <span className="block text-slate-400">
                              Category
                            </span>
                            <b className="mt-1 block text-slate-700">
                              {firstRelated(model.categories)?.name || "Uncategorized"}
                            </b>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-2">
                            <span className="block text-slate-400">
                              Product status
                            </span>
                            <b className="mt-1 block text-slate-700">
                              {cap(model.status)}
                            </b>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                          <span className="text-[10px] text-slate-500">
                            3D asset path
                          </span>
                          <span className="max-w-[55%] truncate font-mono text-[10px] text-slate-500" title={model.model_3d_path || ""}>{model.model_3d_path}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="border-t border-blue-100 bg-blue-50/50 px-5 py-4 text-xs leading-5 text-blue-900">
                    The list above is based on product records currently stored in the database.
                  </div>
                </section>
              )}

              {section === "uploads" && (
                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-extrabold text-[#0b1b3f]">
                      Vendor 3D upload queue
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Products that currently include a 3D model
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Product</th>
                          <th className="px-4 py-3">Vendor</th>
                          <th className="px-4 py-3">Model path</th>
                          <th className="px-4 py-3">Product status</th>
                          <th className="px-5 py-3 text-right">Review</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modelUploads.map((product) => (
                          <tr
                            key={product.id}
                            className="border-t border-slate-50"
                          >
                            <td className="px-5 py-3.5 font-bold text-[#0b1b3f]">
                              {product.title}
                            </td>
                            <td className="px-4 py-3.5 text-slate-500">
                              {firstRelated(product.vendors)?.store_name ||
                                "Techware"}
                            </td>
                            <td className="max-w-[250px] truncate px-4 py-3.5 font-mono text-[10px] text-slate-500">
                              {product.model_3d_path}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={product.status} />
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex justify-end gap-2">
                                {product.vendor_id ? <Link href={`/super-admin/products/${product.id}`} className="rounded-lg bg-blue-50 px-2.5 py-2 font-bold text-blue-700">Review</Link> : <>
                                <button
                                  disabled={busyId === product.id}
                                  onClick={() =>
                                    void approveProduct(product, "approved")
                                  }
                                  className="rounded-lg bg-emerald-50 px-2.5 py-2 font-bold text-emerald-700 disabled:opacity-50"
                                >
                                  Approve
                                </button>
                                <button
                                  disabled={busyId === product.id}
                                  onClick={() =>
                                    void approveProduct(product, "rejected")
                                  }
                                  className="rounded-lg bg-rose-50 px-2.5 py-2 font-bold text-rose-700 disabled:opacity-50"
                                >
                                  Reject
                                </button>
                                </>}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {modelUploads.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-5 py-12 text-center text-slate-400"
                            >
                              There are no model-linked vendor submissions yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {section === "quality" && (
                <div className="grid gap-5 xl:grid-cols-2">
                  <section className="rounded-2xl border border-slate-100 bg-white p-5">
                    <h3 className="font-extrabold text-[#0b1b3f]">
                      3D validation status
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Asset validation is not yet automated in this workspace.
                    </p>
                    <div className="mt-5 space-y-3">
                      {[
                        "GLB format validation",
                        "Triangle count checks",
                        "Texture size checks",
                        "Scale and origin checks",
                        "Unsafe extension checks",
                      ].map((check) => (
                        <div
                          key={check}
                          className="flex items-center justify-between rounded-xl border border-slate-100 p-3"
                        >
                          <span className="text-xs font-semibold text-slate-600">
                            {check}
                          </span>
                          <StatusPill value="not_configured" />
                        </div>
                      ))}
                    </div>
                  </section>
                  <section className="rounded-2xl border border-slate-100 bg-white p-5">
                    <h3 className="font-extrabold text-[#0b1b3f]">
                      Marketplace quality
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Current product review metrics
                    </p>
                    <div className="mt-5 space-y-3">
                      <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-xs">
                        <span className="text-slate-500">
                          Products awaiting review
                        </span>
                        <b className="text-[#0b1b3f]">
                          {metrics.pendingProducts}
                        </b>
                      </div>
                      <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-xs">
                        <span className="text-slate-500">
                          Products with model paths
                        </span>
                        <b className="text-[#0b1b3f]">{modelUploads.length}</b>
                      </div>
                      <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-xs">
                        <span className="text-slate-500">
                          Average product rating
                        </span>
                        <b className="text-[#0b1b3f]">
                          {data.products.length
                            ? (
                                data.products.reduce(
                                  (sum, product) =>
                                    sum + Number(product.average_rating || 0),
                                  0,
                                ) / data.products.length
                              ).toFixed(1)
                            : "—"}{" "}
                          / 5
                        </b>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {section === "categories" && (
                <CategoryCollectionManager onToast={showToast} />
              )}
              {section === "settings" && (
                <section className="max-w-3xl rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <h3 className="font-extrabold text-[#0b1b3f]">
                    Platform settings
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Current marketplace configuration
                  </p>
                  <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <label htmlFor="low-stock-threshold" className="block text-sm font-bold text-[#0b1b3f]">Low stock alert</label>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Show marketplace products in the Overview low stock list when their inventory reaches this quantity. Saved in this browser.</p>
                    <div className="mt-3 flex items-center gap-3">
                      <input id="low-stock-threshold" type="number" min={1} max={100} value={lowStockThreshold} onChange={(event) => {
                        const value = Number(event.target.value);
                        if (Number.isInteger(value) && value >= 1 && value <= 100) {
                          setLowStockThreshold(value);
                          window.localStorage.setItem("techware-admin-low-stock-threshold", String(value));
                        }
                      }} className="h-10 w-24 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700" />
                      <span className="text-xs text-slate-500">units or fewer</span>
                    </div>
                  </div>
                  <div className="mt-5 divide-y divide-slate-100">
                    {[
                      ["Currency", "NGN · amounts stored in kobo"],
                      ["Payment flow", "WhatsApp chat with the product vendor"],
                      ["Product approval", "Super admin review required"],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex flex-wrap justify-between gap-2 py-3 text-xs"
                      >
                        <span className="text-slate-500">{label}</span>
                        <b className="text-slate-700">{value}</b>
                      </div>
                    ))}
                  </div>
                  <Link href="/super-admin/profile" className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50">Manage admin profile <ArrowUpRight size={14}/></Link>
                </section>
              )}

              {section === "products" && (
                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <div>
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        Product catalog
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Approve or reject vendor submitted products
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                      {metrics.pendingProducts} pending review
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Product</th>
                          <th className="px-4 py-3">Vendor</th>
                          <th className="px-4 py-3">Price</th>
                          <th className="px-4 py-3">Stock</th>
                          <th className="px-4 py-3">Rating</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Review</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map((product) => (
                          <tr
                            key={product.id}
                            className="border-t border-slate-50 hover:bg-slate-50/50"
                          >
                            <td className="px-5 py-3.5">
                              <p className="max-w-[260px] truncate font-bold text-[#0b1b3f]">
                                {product.title}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-400">
                                {firstRelated(product.brands)?.name ||
                                  "Techware"}{" "}
                                · {product.condition === 'custom' ? product.custom_condition || 'Custom' : cap(product.condition)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-slate-500">
                              {firstRelated(product.vendors)?.store_name ||
                                "Techware"}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-700">
                              {formatNaira(product.price)}
                            </td>
                            <td className="px-4 py-3.5 text-slate-500">
                              {product.stock_quantity}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                                <Star
                                  size={12}
                                  className="fill-amber-400 text-amber-400"
                                />{" "}
                                {Number(product.average_rating).toFixed(1)}{" "}
                                <small className="font-normal text-slate-400">
                                  ({product.review_count})
                                </small>
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill value={product.status} />
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex justify-end gap-1.5">
                                {product.vendor_id ? <Link href={`/super-admin/products/${product.id}`} className="rounded-lg bg-blue-50 px-2.5 py-2 font-bold text-blue-700">Review</Link> : <>
                                {product.status !== "approved" && (
                                  <button
                                    disabled={busyId === product.id}
                                    onClick={() =>
                                      void approveProduct(product, "approved")
                                    }
                                    className="rounded-lg bg-emerald-50 px-2.5 py-2 font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                  >
                                    <Check size={14} />
                                  </button>
                                )}
                                {product.status !== "rejected" && (
                                  <button
                                    disabled={busyId === product.id}
                                    onClick={() =>
                                      void approveProduct(product, "rejected")
                                    }
                                    className="rounded-lg bg-rose-50 px-2.5 py-2 font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                                </>}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredProducts.length === 0 && (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-5 py-10 text-center text-slate-400"
                            >
                              No products match this search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {section === "vendors" && (
                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                    <div>
                      <h3 className="font-extrabold text-[#0b1b3f]">
                        Vendor performance
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Sales, returns, product quality and application status
                      </p>
                    </div>
                    <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                      {metrics.pendingVendors} applications pending
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Vendor</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Listed</th>
                          <th className="px-4 py-3">Units sold</th>
                          <th className="px-4 py-3">Returns / rate</th>
                          <th className="px-4 py-3">Avg. quality</th>
                          <th className="px-5 py-3 text-right">Review</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredVendors.map((row) => {
                          const stats = vendorMetrics.find(
                            (entry) => entry.vendor.id === row.id,
                          )!;
                          const company = Array.isArray(row.vendor_companies)
                            ? row.vendor_companies[0]
                            : row.vendor_companies;
                          return (
                            <tr
                              key={row.id}
                              className="border-t border-slate-50"
                            >
                              <td className="px-5 py-3.5">
                                <p className="font-bold text-[#0b1b3f]">
                                  {row.store_name}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {company
                                    ? `${company.city}, ${company.state}`
                                    : shortDate(row.created_at)}
                                </p>
                                {row.whatsapp_phone && (
                                  <p className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700">
                                    <MessageCircle size={11} />{" "}
                                    {row.whatsapp_phone}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusPill value={row.status} />
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-600">
                                {stats.vendorProducts.length}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-600">
                                {stats.sold}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-600">
                                {stats.returned}{" "}
                                <small className="text-slate-400">
                                  ({stats.returnRate.toFixed(1)}%)
                                </small>
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                                  <Star
                                    size={12}
                                    className="fill-amber-400 text-amber-400"
                                  />
                                  {stats.rating ? stats.rating.toFixed(1) : "—"}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setReviewingVendor(row)}
                                    aria-label={`Review ${row.store_name}`}
                                    title="View vendor application details"
                                    className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                  >
                                    <Eye size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredVendors.length === 0 && (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-5 py-10 text-center text-slate-400"
                            >
                              No vendors match this search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {section === "orders" && (
                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-extrabold text-[#0b1b3f]">
                      Order operations
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      WhatsApp payment is pending until the vendor confirms.
                      Update order and payment status here.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[960px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Order reference</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Total</th>
                          <th className="px-4 py-3">Order status</th>
                          <th className="px-4 py-3">Payment status</th>
                          <th className="px-5 py-3">Placed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order) => (
                          <tr
                            key={order.id}
                            className="border-t border-slate-50"
                          >
                            <td className="px-5 py-3.5">
                              <p className="font-bold text-[#0b1b3f]">
                                {order.payment_reference ||
                                  order.id.slice(0, 8).toUpperCase()}
                              </p>
                              <p className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700">
                                <MessageCircle size={11} /> WhatsApp
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-slate-600">
                                {order.delivery_address?.firstName || ""}{" "}
                                {order.delivery_address?.lastName || ""}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-400">
                                {order.delivery_address?.email ||
                                  order.delivery_address?.phone ||
                                  "—"}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-700">
                              {formatNaira(order.total)}
                            </td>
                            <td className="px-4 py-3.5">
                              <CustomSelect
                                ariaLabel="Update order status"
                                value={order.status}
                                disabled={busyId === order.id}
                                onValueChange={(value) =>
                                  void updateOrderStatus(order.id, value)
                                }
                                triggerClassName="min-h-9 rounded-lg px-2 py-1 text-[11px]"
                                options={[
                                  "pending",
                                  "confirmed",
                                  "processing",
                                  "shipped",
                                  "delivered",
                                  "cancelled",
                                  "returned",
                                ].map((value) => ({
                                  value,
                                  label:
                                    value.charAt(0).toUpperCase() +
                                    value.slice(1),
                                }))}
                              />
                            </td>
                            <td className="px-4 py-3.5">
                              <CustomSelect
                                ariaLabel="Update payment status"
                                value={order.payment_status}
                                disabled={busyId === order.id}
                                onValueChange={(value) =>
                                  void runAdminAction(
                                    order.id,
                                    () =>
                                      supabase
                                        .from("orders")
                                        .update({ payment_status: value })
                                        .eq("id", order.id),
                                    "Payment status updated.",
                                  )
                                }
                                triggerClassName="min-h-9 rounded-lg px-2 py-1 text-[11px]"
                                options={[
                                  "pending",
                                  "paid",
                                  "failed",
                                  "refunded",
                                ].map((value) => ({
                                  value,
                                  label:
                                    value.charAt(0).toUpperCase() +
                                    value.slice(1),
                                }))}
                              />
                            </td>
                            <td className="px-5 py-3.5 text-slate-400">
                              {shortDate(order.created_at)}
                            </td>
                          </tr>
                        ))}
                        {filteredOrders.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-5 py-10 text-center text-slate-400"
                            >
                              No orders match this search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {section === "customers" && (
                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-extrabold text-[#0b1b3f]">
                      Customer directory
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Customer profiles and marketplace activity
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-3">Customer</th>
                          <th className="px-4 py-3">Email</th>
                          <th className="px-4 py-3">Orders</th>
                          <th className="px-4 py-3">Total value</th>
                          <th className="px-5 py-3">Joined</th>
                          <th className="px-4 py-3 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCustomers.map((customer) => {
                          const customerOrders = data.orders.filter(
                            (order) => order.user_id === customer.id,
                          );
                          return (
                            <tr
                              key={customer.id}
                              className="border-t border-slate-50"
                            >
                              <td className="px-5 py-3.5 font-bold text-[#0b1b3f]">
                                {customer.full_name || "New customer"}
                              </td>
                              <td className="px-4 py-3.5 text-slate-500">
                                {customer.email}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-600">
                                {customerOrders.length}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-600">
                                {formatNaira(
                                  customerOrders.reduce(
                                    (sum, order) =>
                                      sum + Number(order.total || 0),
                                    0,
                                  ),
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-slate-400">
                                {shortDate(customer.created_at)}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <button type="button" onClick={() => setViewingCustomer(customer)} aria-label={`View ${customer.full_name || customer.email} details`} title="View customer details" className="inline-grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Eye size={16}/></button>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredCustomers.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-5 py-10 text-center text-slate-400"
                            >
                              No customers match this search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span>Techware Super Admin · Live database view</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{" "}
              Secure admin session
            </span>
          </footer>
        </main>
      </div>
      {reviewingVendor && (
        <VendorReviewPanel
          vendor={reviewingVendor}
          onClose={() => setReviewingVendor(null)}
          onStatusUpdate={(status, reason) => updateVendor(reviewingVendor, status, reason)}
        />
      )}
      {viewingCustomer && (() => {
        const customerOrders = data.orders.filter((order) => order.user_id === viewingCustomer.id);
        const latestAddress = customerOrders[0]?.delivery_address;
        return <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setViewingCustomer(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="customer-details-title" onClick={(event) => event.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-50 text-sm font-bold text-blue-700">{viewingCustomer.avatar_url ? <><span className="sr-only">Customer photo</span><img src={viewingCustomer.avatar_url} alt="" className="h-full w-full object-cover"/></> : (viewingCustomer.full_name || viewingCustomer.email).slice(0, 1).toUpperCase()}</span><div><p className="text-xs font-bold uppercase tracking-wider text-blue-600">Customer profile</p><h2 id="customer-details-title" className="mt-1 text-xl font-black text-[#0b1b3f]">{viewingCustomer.full_name || 'New customer'}</h2></div></div><button type="button" onClick={() => setViewingCustomer(null)} aria-label="Close customer details" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18}/></button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[['Email', viewingCustomer.email], ['Phone', viewingCustomer.phone || 'Not provided'], ['Gender', viewingCustomer.gender?.replaceAll('_', ' ') || 'Not provided'], ['Joined', shortDate(viewingCustomer.created_at)], ['Recent delivery city', latestAddress?.city || 'Not available'], ['Recent delivery state', latestAddress?.state || 'Not available']].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold capitalize text-slate-700">{value}</p></div>)}
            </div>
            <div className="mt-6"><h3 className="text-sm font-extrabold text-[#0b1b3f]">Orders ({customerOrders.length})</h3>{customerOrders.length === 0 ? <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">This customer has not placed an order yet.</p> : <div className="mt-3 space-y-2">{customerOrders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3"><div><p className="text-xs font-bold text-slate-700">{order.id.slice(0, 8).toUpperCase()} · {shortDate(order.created_at)}</p><p className="mt-1 text-[11px] capitalize text-slate-400">{order.status} · payment {order.payment_status}</p></div><p className="text-sm font-bold text-[#0b1b3f]">{formatNaira(Number(order.total || 0))}</p></div>)}</div>}</div>
          </section>
        </div>;
      })()}
      <ConfirmDialog
        open={confirmLogout}
        title="Log out of Techware?"
        message="You’ll be signed out of the super admin dashboard and returned to the secure login page."
        confirmLabel="Yes, log out"
        loading={isSigningOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          void signOut();
        }}
      />
      <AdminToast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
