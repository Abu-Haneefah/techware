"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useShop } from "@/context/ShopContext";
import type { User as AuthUser } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import AdminToast from "@/components/admin/AdminToast";
import { useAdminToast } from "@/components/admin/useAdminToast";
import NotificationBell from "@/components/notifications/NotificationBell";
import SignInPromptModal from '@/components/account/SignInPromptModal'
import { DEFAULT_SITE_SETTINGS, type SiteSettings, whatsappDigits } from '@/lib/site-settings'
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  Laptop,
  Keyboard,
  Mouse,
  Plug,
  Smartphone,
  Headphones,
  LogOut,
} from "lucide-react";

const NAV_LINKS = [
  {
    label: "Laptops",
    href: "/category/laptops",
    icon: Laptop,
    submenu: [
      { label: "Dell Laptops", href: "/category/laptops?brand=dell" },
      { label: "HP Laptops", href: "/category/laptops?brand=hp" },
      { label: "Lenovo Laptops", href: "/category/laptops?brand=lenovo" },
      { label: "Acer Laptops", href: "/category/laptops?brand=acer" },
      { label: "All Laptops", href: "/category/laptops" },
    ],
  },
  {
    label: "Accessories",
    href: "/category/accessories",
    icon: Keyboard,
    submenu: [
      { label: "Keyboards", href: "/category/keyboards", icon: Keyboard },
      { label: "Mice", href: "/category/mice", icon: Mouse },
      { label: "Chargers", href: "/category/chargers", icon: Plug },
      { label: "Phone Cases", href: "/category/phone-cases", icon: Smartphone },
      { label: "Earbuds", href: "/category/earbuds", icon: Headphones },
    ],
  },
  { label: "Deals", href: "/deals" },
  { label: "Vendors", href: "/vendors" },
];

type MarketplaceUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  dashboardHref: string;
  dashboardLabel: string;
};

function mapMarketplaceUser(user: AuthUser): MarketplaceUser {
  const metadata = user.user_metadata || {};
  return {
    id: user.id,
    email: user.email || "",
    name: String(
      metadata.full_name ||
        metadata.name ||
        user.email?.split("@")[0] ||
        "Techware customer",
    ),
    avatarUrl:
      typeof metadata.avatar_url === "string"
        ? metadata.avatar_url
        : typeof metadata.picture === "string"
          ? metadata.picture
          : null,
    dashboardHref: "/account",
    dashboardLabel: "My dashboard",
  };
}

export default function Navbar({ settings = DEFAULT_SITE_SETTINGS }: { settings?: SiteSettings }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDropdown, setMobileDropdown] = useState<string | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [marketplaceUser, setMarketplaceUser] =
    useState<MarketplaceUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showOrderSignIn, setShowOrderSignIn] = useState(false);
  const supabase = useMemo(() => createClient(), []);
  const { toast, showToast, dismissToast } = useAdminToast();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.get("signed_out") !== "1") return;
    showToast("success", "You have successfully signed out");
    currentUrl.searchParams.delete("signed_out");
    window.history.replaceState({}, "", `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
  }, [showToast]);

  useEffect(() => {
    let active = true;
    let currentAuthUserId: string | null = null;
    let hasAuthSnapshot = false;
    const applyUser = (user: AuthUser | null) => {
      if (!active) return;
      if (!user) {
        setMarketplaceUser(null);
        setProfileOpen(false);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      setMarketplaceUser(mapMarketplaceUser(user));
      window.setTimeout(() => {
        void supabase
          .from("profiles")
          .select("full_name, avatar_url, role")
          .eq("id", user.id)
          .maybeSingle()
          .then(({ data }) => {
            if (!active) return;
            if (data) {
              setMarketplaceUser((current) =>
                current?.id === user.id
                  ? {
                      ...current,
                      name: data.full_name || current.name,
                      avatarUrl: data.avatar_url || current.avatarUrl,
                      dashboardHref:
                        data.role === "super_admin"
                          ? "/super-admin"
                          : data.role === "vendor"
                            ? "/vendor/dashboard"
                            : "/account",
                      dashboardLabel:
                        data.role === "super_admin"
                          ? "Admin dashboard"
                          : data.role === "vendor"
                            ? "Dashboard"
                            : "My dashboard",
                    }
                  : current,
              );
            }
            setAuthReady(true);
          }, () => {
            if (active) setAuthReady(true);
          });
      }, 0);
    };

    void supabase.auth.getSession().then(({ data }) => {
      currentAuthUserId = data.session?.user.id ?? null;
      hasAuthSnapshot = true;
      applyUser(data.session?.user ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUserId = session?.user.id ?? null;
      if (event === "SIGNED_IN" && hasAuthSnapshot && !currentAuthUserId && nextUserId) {
        showToast("success", "You have successfully signed in");
      }
      if (event === "SIGNED_OUT" && hasAuthSnapshot && currentAuthUserId) {
        showToast("success", "You have successfully signed out");
      }
      currentAuthUserId = nextUserId;
      hasAuthSnapshot = true;
      applyUser(session?.user ?? null);
    });
    const handleProfileUpdated = (event: Event) => {
      const updated = (
        event as CustomEvent<{ full_name: string; avatar_url: string | null }>
      ).detail;
      setMarketplaceUser((current) =>
        current
          ? {
              ...current,
              name: updated.full_name || current.name,
              avatarUrl: updated.avatar_url || null,
            }
          : current,
      );
    };
    window.addEventListener("techware:profile-updated", handleProfileUpdated);
    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener(
        "techware:profile-updated",
        handleProfileUpdated,
      );
    };
  }, [showToast, supabase]);

  async function signOut() {
    setIsSigningOut(true);
    const { error } = await supabase.auth.signOut({ scope: "local" });
    setIsSigningOut(false);
    if (error) {
      showToast(
        "error",
        error.message || "Could not sign out. Please try again.",
      );
      return;
    }
    setConfirmLogout(false);
    setProfileOpen(false);
    setMobileOpen(false);
  }

  const { cartCount, wishlistCount } = useShop();

  async function orderWithTechware() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setShowOrderSignIn(true); return }
    window.location.href = `https://wa.me/${whatsappDigits(settings.support_whatsapp)}`
  }

  return (
    <>
      {/* Top announcement bar */}
      {(settings.announcement_enabled || settings.support_whatsapp) && <div className="bg-tw-navy text-white text-xs md:text-sm py-2 px-4 text-center">
        {settings.announcement_enabled && settings.announcement_text && <span>🇳🇬 {settings.announcement_text}{settings.support_whatsapp ? ' · ' : ''}</span>}
        {settings.support_whatsapp && <button type="button" onClick={() => void orderWithTechware()} className="text-tw-green font-semibold hover:underline">Chat with Techware on WhatsApp</button>}
      </div>}

      {/* Main Navbar */}
      <nav
        className={`sticky top-0 z-50 w-full transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md shadow-md"
            : "bg-white border-b border-gray-100"
        }`}
      >
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-18">
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link
                href="/"
                aria-label="Techware home"
                className="group flex items-center gap-2 sm:gap-2.5"
              >
                <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-tw-blue transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10">
                  <span className="text-lg font-black leading-none text-white sm:text-xl">
                    T
                  </span>
                  <div className="absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full bg-tw-green" />
                </div>
                <span className="text-base font-bold tracking-tight text-tw-navy sm:text-lg md:text-xl">
                  techware<span className="text-tw-green">.</span>
                </span>
              </Link>
            </div>

            {/* Desktop Nav Links */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <div
                  key={link.label}
                  className="relative group"
                  onMouseEnter={() =>
                    link.submenu && setActiveDropdown(link.label)
                  }
                  onMouseLeave={() => setActiveDropdown(null)}
                >
                  <Link
                    href={link.href}
                    className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-150 ${
                      activeDropdown === link.label
                        ? "text-tw-blue bg-blue-50"
                        : "text-gray-700 hover:text-tw-blue hover:bg-blue-50"
                    }`}
                  >
                    {link.label}
                    {link.submenu && (
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${activeDropdown === link.label ? "rotate-180" : ""}`}
                      />
                    )}
                  </Link>

                  {/* Dropdown */}
                  {link.submenu && activeDropdown === link.label && (
                    <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-2xl shadow-card-hover border border-gray-100 py-2 z-50 animate-fade-in">
                      {link.submenu.map((sub) => (
                        <Link
                          key={sub.label}
                          href={sub.href}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:text-tw-blue hover:bg-blue-50 transition-colors duration-150"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Search + Icons */}
            <div className="hidden md:flex items-center gap-2">
              {/* Search bar */}
              <div
                className={`relative transition-all duration-300 ${searchOpen ? "w-64" : "w-10"}`}
              >
                {searchOpen ? (
                  <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 gap-2">
                    <Search size={16} className="text-gray-400 flex-shrink-0" />
                    <input
                      autoFocus
                      type="text"
                      placeholder="Search laptops, accessories..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setSearchOpen(false);
                          setSearchQuery("");
                        }
                        if (e.key === "Enter" && searchQuery) {
                          window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
                        }
                      }}
                      onBlur={() => {
                        if (!searchQuery) {
                          setSearchOpen(false);
                        }
                      }}
                      className="bg-transparent text-sm text-gray-800 outline-none w-full placeholder-gray-400"
                    />
                    <button
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                    >
                      <X
                        size={14}
                        className="text-gray-400 hover:text-gray-600"
                      />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setSearchOpen(true)}
                    className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-600 hover:text-tw-blue hover:bg-blue-50 transition-colors duration-150"
                    aria-label="Search"
                  >
                    <Search size={20} />
                  </button>
                )}
              </div>

              {/* Wishlist */}
              <Link
                href="/wishlist"
                className="relative w-10 h-10 flex items-center justify-center rounded-xl text-gray-600 hover:text-tw-blue hover:bg-blue-50 transition-colors duration-150"
                aria-label="Wishlist"
              >
                <Heart size={20} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-tw-green text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <Link
                href="/cart"
                className="relative w-10 h-10 flex items-center justify-center rounded-xl text-gray-600 hover:text-tw-blue hover:bg-blue-50 transition-colors duration-150"
                aria-label="Cart"
              >
                <ShoppingBag size={20} />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-tw-blue text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>

              {authReady && marketplaceUser && <NotificationBell className="border-transparent text-gray-600 hover:bg-blue-50 hover:text-tw-blue" />}

              {/* Account */}
              {!authReady ? (
                <span
                  aria-hidden="true"
                  className="h-12 w-28 animate-pulse rounded-xl bg-gray-100"
                />
              ) : marketplaceUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileOpen(!profileOpen)}
                    aria-label="Open your account menu"
                    aria-expanded={profileOpen}
                    className="grid h-11 w-11 place-items-center rounded-full border border-gray-200 bg-white p-0.5 transition hover:border-blue-300 hover:ring-2 hover:ring-blue-100"
                  >
                    <span className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-tw-blue">
                      {marketplaceUser.avatarUrl ? (
                        <img
                          src={marketplaceUser.avatarUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        marketplaceUser.name.slice(0, 1).toUpperCase()
                      )}
                    </span>
                  </button>
                  {profileOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-14 z-[60] w-64 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl"
                    >
                      <div className="border-b border-gray-100 px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-tw-navy">
                          {marketplaceUser.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {marketplaceUser.email}
                        </p>
                      </div>
                      <Link
                        role="menuitem"
                        href={marketplaceUser.dashboardHref}
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-blue-50 hover:text-tw-blue"
                      >
                        {marketplaceUser.dashboardLabel}
                      </Link>
                      <button
                        role="menuitem"
                        type="button"
                        disabled={isSigningOut}
                        onClick={() => setConfirmLogout(true)}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <LogOut size={16} />
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/account"
                  className="flex h-10 items-center gap-2 rounded-xl bg-tw-blue px-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-tw-blue-dark"
                >
                  <User size={15} />
                  <span>Sign in</span>
                </Link>
              )}
            </div>

            {/* Mobile: cart + hamburger */}
            <div className="flex md:hidden items-center gap-2">
              <Link
                href="/cart"
                className="relative w-10 h-10 flex items-center justify-center rounded-xl text-gray-600"
                aria-label="Cart"
              >
                <ShoppingBag size={20} />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-tw-blue text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
              {authReady && marketplaceUser && <NotificationBell className="border-transparent text-gray-600" />}
              {authReady && marketplaceUser && (
                <Link
                  href={marketplaceUser.dashboardHref}
                  aria-label={marketplaceUser.dashboardLabel}
                  className="grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-gray-200 bg-blue-100 text-sm font-bold text-tw-blue"
                >
                  {marketplaceUser.avatarUrl ? (
                    <img
                      src={marketplaceUser.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    marketplaceUser.name.slice(0, 1).toUpperCase()
                  )}
                </Link>
              )}
              <button
                onClick={() => {
                  setMobileOpen(!mobileOpen);
                  setMobileDropdown(null);
                }}
                className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 transition-colors duration-150"
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-1 animate-fade-in">
            {/* Mobile search */}
            <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 gap-2 mb-3">
              <Search size={16} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search laptops, accessories..."
                className="bg-transparent text-sm outline-none w-full placeholder-gray-400"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const val = (e.target as HTMLInputElement).value;
                    if (val) {
                      window.location.href = `/search?q=${encodeURIComponent(val)}`;
                    }
                  }
                }}
              />
            </div>

            {NAV_LINKS.map((link) => (
              <div key={link.label}>
                {link.submenu ? (
                  <div className="flex items-center rounded-xl hover:bg-blue-50">
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-11 flex-1 items-center px-3 py-2.5 text-sm font-semibold text-gray-800 hover:text-tw-blue"
                    >
                      {link.label}
                    </Link>
                    <button
                      type="button"
                      aria-label={`${mobileDropdown === link.label ? "Collapse" : "Expand"} ${link.label}`}
                      aria-expanded={mobileDropdown === link.label}
                      onClick={() => setMobileDropdown(mobileDropdown === link.label ? null : link.label)}
                      className="grid h-10 w-10 place-items-center rounded-lg text-gray-500"
                    >
                      <ChevronDown size={16} className={`transition-transform ${mobileDropdown === link.label ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                ) : (
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-800 hover:text-tw-blue hover:bg-blue-50"
                  >
                    {link.label}
                  </Link>
                )}
                {link.submenu && mobileDropdown === link.label && (
                  <div className="space-y-0.5 pl-4">
                    {link.submenu.map((sub) => (
                      <Link
                        key={sub.label}
                        href={sub.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center rounded-xl px-3 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-tw-blue"
                      >
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
              {!authReady ? (
                <span
                  aria-hidden="true"
                  className="h-12 w-full animate-pulse rounded-xl bg-gray-100"
                />
              ) : marketplaceUser ? (
                <>
                  <Link
                    href={marketplaceUser.dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="flex h-12 items-center gap-3 rounded-xl bg-blue-50 px-3 text-sm font-semibold text-tw-navy"
                  >
                    <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-tw-blue">
                      {marketplaceUser.avatarUrl ? (
                        <img
                          src={marketplaceUser.avatarUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        marketplaceUser.name.slice(0, 1).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {marketplaceUser.dashboardLabel}
                    </span>
                    <ChevronDown size={15} className="-rotate-90" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmLogout(true)}
                    className="flex h-12 w-full items-center gap-2 rounded-xl border border-gray-200 px-4 text-left text-sm font-semibold text-rose-600"
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </>
              ) : (
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary h-12 w-full justify-center py-0"
                >
                  <User size={16} />
                  Sign in
                </Link>
              )}
              <Link
                href="/vendor/register"
                className="btn-outline w-full justify-center text-sm"
              >
                Become a Vendor
              </Link>
            </div>
          </div>
        )}
      </nav>
      <ConfirmDialog
        open={confirmLogout}
        title="Log out of Techware?"
        message="You’ll be signed out of your account and returned to the marketplace."
        confirmLabel="Yes, log out"
        loading={isSigningOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => void signOut()}
      />
      <SignInPromptModal open={showOrderSignIn} returnTo="/" onClose={() => setShowOrderSignIn(false)}/>
      <AdminToast toast={toast} onDismiss={dismissToast} />
    </>
  );
}
