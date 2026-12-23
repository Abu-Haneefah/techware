"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  Megaphone,
  RefreshCw,
  Send,
  Store,
  Users,
  X,
} from "lucide-react";
import AdminToast from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import MiniSpinner from "@/components/admin/MiniSpinner";
import { useAdminToast } from "@/components/admin/useAdminToast";

type Audience = "customers" | "vendors" | "both";

interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  audience: Audience;
  cta_label: string | null;
  cta_url: string | null;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  status: "sent" | "partial" | "failed";
  created_by: string | null;
  created_at: string;
  creator_name: string | null;
  creator_email: string | null;
}

interface AudienceCounts {
  customers: number;
  vendors: number;
  both: number;
}

const audienceOptions: Array<{
  id: Audience;
  label: string;
  description: string;
  icon: typeof Users;
}> = [
  {
    id: "customers",
    label: "Customers",
    description: "Email all active customer accounts",
    icon: Users,
  },
  {
    id: "vendors",
    label: "Vendors",
    description: "Email all active vendor accounts",
    icon: Store,
  },
  {
    id: "both",
    label: "Both",
    description: "Email all customers and vendors",
    icon: Megaphone,
  },
];

const audienceBadge = (audience: Audience) => {
  if (audience === "vendors") {
    return "bg-violet-50 text-violet-700 ring-violet-100";
  }
  if (audience === "customers") {
    return "bg-blue-50 text-blue-700 ring-blue-100";
  }
  return "bg-emerald-50 text-emerald-700 ring-emerald-100";
};

const audienceLabel = (audience: Audience) => {
  if (audience === "both") return "Customers & Vendors";
  return audience.charAt(0).toUpperCase() + audience.slice(1);
};

const statusBadge = (status: AnnouncementRecord["status"]) => {
  if (status === "sent") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  }
  if (status === "partial") {
    return "bg-amber-50 text-amber-700 ring-amber-100";
  }
  return "bg-rose-50 text-rose-700 ring-rose-100";
};

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function Announcements({ search = "" }: { search?: string }) {
  const { toast, showToast, dismissToast } = useAdminToast();
  const [counts, setCounts] = useState<AudienceCounts>({
    customers: 0,
    vendors: 0,
    both: 0,
  });
  const [history, setHistory] = useState<AnnouncementRecord[]>([]);
  const [migrationMissing, setMigrationMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selected, setSelected] = useState<AnnouncementRecord | null>(null);

  const [audience, setAudience] = useState<Audience>("both");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");

  const loadAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/super-admin/announcements", {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as {
        counts?: AudienceCounts;
        announcements?: AnnouncementRecord[];
        migrationMissing?: boolean;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Could not load announcements.");
      }

      setCounts(payload?.counts || { customers: 0, vendors: 0, both: 0 });
      setHistory(payload?.announcements || []);
      setMigrationMissing(Boolean(payload?.migrationMissing));
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not load announcements.",
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  useEffect(() => {
    if (!selected && !previewOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelected(null);
        setPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, previewOpen]);

  const targetCount = counts[audience];

  const validateForm = () => {
    if (!title.trim()) {
      showToast("error", "Enter an announcement subject.");
      return false;
    }
    if (!message.trim()) {
      showToast("error", "Enter an announcement message.");
      return false;
    }
    if (ctaUrl.trim() && !ctaLabel.trim()) {
      showToast("error", "Add a button label for your link.");
      return false;
    }
    if (ctaLabel.trim() && !ctaUrl.trim()) {
      showToast("error", "Add a button link for your label.");
      return false;
    }
    if (targetCount === 0) {
      showToast(
        "error",
        `There are no active ${audience === "both" ? "customers or vendors" : audience} to email.`,
      );
      return false;
    }
    return true;
  };

  const handleOpenConfirm = () => {
    if (validateForm()) {
      setConfirmOpen(true);
    }
  };

  const handleSend = async () => {
    setConfirmOpen(false);
    setSending(true);
    try {
      const response = await fetch("/api/super-admin/announcements", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          audience,
          ctaLabel: ctaLabel.trim(),
          ctaUrl: ctaUrl.trim(),
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        sentCount?: number;
        failedCount?: number;
        recipientCount?: number;
        status?: "sent" | "partial" | "failed";
        warning?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Could not send announcement.");
      }

      if (payload?.status === "partial") {
        showToast(
          "error",
          `Sent to ${payload.sentCount}/${payload.recipientCount} recipients (${payload.failedCount} failed).`,
        );
      } else {
        showToast(
          "success",
          payload?.warning ||
            `Announcement emailed to ${payload?.sentCount || targetCount} recipient${(payload?.sentCount || targetCount) === 1 ? "" : "s"}.`,
        );
      }

      setTitle("");
      setMessage("");
      setCtaLabel("");
      setCtaUrl("");
      await loadAnnouncements();
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not send announcement.",
      );
    } finally {
      setSending(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return history;
    return history.filter((item) =>
      `${item.title} ${item.message} ${item.audience} ${item.status} ${item.creator_name || ""} ${item.creator_email || ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [history, search]);

  return (
    <div className="space-y-6">
      {migrationMissing && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs text-amber-800">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Announcements history table not migrated yet</p>
            <p className="mt-1 leading-5">
              Emails can still be sent, but run{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/20261223000002_announcements.sql
              </code>{" "}
              in the Supabase SQL Editor to store announcement history.
            </p>
          </div>
        </div>
      )}

      {/* Compose Announcement */}
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
              <Megaphone size={19} />
            </span>
            <div>
              <h3 className="font-extrabold text-[#0b1b3f]">
                Send an announcement
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Each recipient receives an individual branded email via Brevo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAnnouncements()}
            disabled={loading}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh counts
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {/* Audience selector */}
          <div>
            <p className="text-xs font-bold text-slate-600">Recipients</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {audienceOptions.map((option) => {
                const Icon = option.icon;
                const active = audience === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAudience(option.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "border-[#1d4ed8] bg-blue-50/70 ring-2 ring-blue-100"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                        active
                          ? "bg-[#1d4ed8] text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#0b1b3f]">
                          {option.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-blue-100 text-blue-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {loading ? "…" : counts[option.id]}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-4 text-slate-500">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject */}
          <label className="block">
            <span className="flex items-center justify-between text-xs font-bold text-slate-600">
              <span>Subject / Title</span>
              <span className="font-normal text-slate-400">
                {title.length}/180
              </span>
            </span>
            <input
              type="text"
              value={title}
              maxLength={180}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Weekend Promo: Up to 20% Off Business Laptops"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
            />
          </label>

          {/* Message */}
          <label className="block">
            <span className="flex items-center justify-between text-xs font-bold text-slate-600">
              <span>Message</span>
              <span className="font-normal text-slate-400">
                {message.length}/5000
              </span>
            </span>
            <textarea
              rows={5}
              value={message}
              maxLength={5000}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write your announcement message. Line breaks will be preserved in the email."
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
            />
          </label>

          {/* Optional CTA button */}
          <div className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold text-slate-600">
                Button label <span className="font-normal text-slate-400">(optional)</span>
              </span>
              <input
                type="text"
                value={ctaLabel}
                maxLength={60}
                onChange={(event) => setCtaLabel(event.target.value)}
                placeholder="e.g. View Deals"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-slate-600">
                Button link <span className="font-normal text-slate-400">(optional)</span>
              </span>
              <input
                type="text"
                value={ctaUrl}
                maxLength={500}
                onChange={(event) => setCtaUrl(event.target.value)}
                placeholder="e.g. /deals or https://techware.ng/deals"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
              />
            </label>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Mail size={14} className="text-blue-600" />
              Ready to send to{" "}
              <strong className="text-[#0b1b3f]">
                {loading ? "…" : targetCount}
              </strong>{" "}
              {audience === "both"
                ? "customer & vendor"
                : audience === "vendors"
                  ? "vendor"
                  : "customer"}{" "}
              email{targetCount === 1 ? "" : "s"}.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                disabled={!title.trim() && !message.trim()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Eye size={15} />
                Preview email
              </button>
              <button
                type="button"
                onClick={handleOpenConfirm}
                disabled={sending || loading}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <MiniSpinner size={15} />
                    Sending…
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Send announcement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sent history */}
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-extrabold text-[#0b1b3f]">
              Announcement history
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Click any announcement to view the full message and delivery
              stats.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
            {filteredHistory.length} sent
          </span>
        </div>

        {loading && history.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-slate-400">
            <Loader2 size={16} className="animate-spin text-blue-600" />
            Loading announcements…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-4 py-3">Audience</th>
                  <th className="px-4 py-3">Delivery</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Sent</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="cursor-pointer border-t border-slate-50 transition hover:bg-slate-50/70"
                  >
                    <td className="max-w-sm px-5 py-3.5">
                      <p className="truncate font-bold text-[#0b1b3f]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                        {item.message}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${audienceBadge(item.audience)}`}
                      >
                        {audienceLabel(item.audience)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-600">
                      {item.sent_count} / {item.recipient_count}
                      {item.failed_count > 0 && (
                        <span className="ml-1.5 text-[10px] text-rose-600">
                          ({item.failed_count} failed)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ring-1 ring-inset ${statusBadge(item.status)}`}
                      >
                        {item.status === "sent" && <CheckCircle2 size={12} />}
                        {item.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-400">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelected(item);
                        }}
                        aria-label={`View ${item.title}`}
                        className="inline-grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-400"
                    >
                      {history.length === 0
                        ? "No announcements sent yet."
                        : "No announcements match this search."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Email preview modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setPreviewOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-email-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  Email preview · {audienceLabel(audience)}
                </p>
                <h2
                  id="preview-email-title"
                  className="text-lg font-black text-[#0b1b3f]"
                >
                  How recipients will see it
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <div className="bg-[#0b1b3f] px-6 py-5 text-white">
                <p className="text-[10px] font-bold tracking-[0.14em] text-blue-200">
                  {audience === "vendors"
                    ? "TECHWARE VENDOR ANNOUNCEMENT"
                    : audience === "customers"
                      ? "TECHWARE ANNOUNCEMENT"
                      : "TECHWARE MARKETPLACE ANNOUNCEMENT"}
                </p>
                <h3 className="mt-2 text-xl font-black leading-snug">
                  {title.trim() || "Announcement subject"}
                </h3>
              </div>
              <div className="space-y-4 bg-white px-6 py-5 text-sm leading-6 text-slate-700">
                <p>Hello Recipient Name,</p>
                <p className="whitespace-pre-wrap break-words">
                  {message.trim() || "Your announcement message will appear here."}
                </p>
                {ctaLabel.trim() && ctaUrl.trim() && (
                  <p className="pt-1">
                    <span className="inline-block rounded-lg bg-[#1d4ed8] px-5 py-2.5 text-sm font-bold text-white">
                      {ctaLabel.trim()}
                    </span>
                  </p>
                )}
                <div className="border-t border-slate-100 pt-4 text-xs text-slate-400">
                  You received this announcement because you have an active
                  account on <span className="font-bold text-blue-700">Techware</span>.
                  <br />
                  The Techware Team
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Announcement detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-details-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${audienceBadge(selected.audience)}`}
                  >
                    {audienceLabel(selected.audience)}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ring-1 ring-inset ${statusBadge(selected.status)}`}
                  >
                    {selected.status}
                  </span>
                </div>
                <h2
                  id="announcement-details-title"
                  className="mt-3 text-xl font-black text-[#0b1b3f]"
                >
                  {selected.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Sent {formatDate(selected.created_at)}
                  {selected.creator_name || selected.creator_email
                    ? ` by ${selected.creator_name || selected.creator_email}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close announcement details"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Message
              </p>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">
                {selected.message}
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Recipients
                </p>
                <p className="mt-1 text-lg font-black text-[#0b1b3f]">
                  {selected.recipient_count}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600">
                  Delivered
                </p>
                <p className="mt-1 text-lg font-black text-emerald-700">
                  {selected.sent_count}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-rose-500">
                  Failed
                </p>
                <p className="mt-1 text-lg font-black text-rose-700">
                  {selected.failed_count}
                </p>
              </div>
            </div>

            {selected.cta_label && selected.cta_url && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Action button
                </p>
                <p className="mt-1 text-xs font-bold text-slate-700">
                  {selected.cta_label} —{" "}
                  <a
                    href={selected.cta_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono font-normal text-blue-700 hover:underline"
                  >
                    {selected.cta_url}
                  </a>
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Send this announcement?"
        message={`This will email "${title.trim()}" to ${targetCount} active ${audience === "both" ? "customer and vendor" : audience === "vendors" ? "vendor" : "customer"} account${targetCount === 1 ? "" : "s"}. Emails cannot be unsent.`}
        confirmLabel={`Yes, send to ${targetCount}`}
        loadingLabel="Sending emails…"
        confirmClassName="bg-[#1d4ed8] hover:bg-blue-700"
        loading={sending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleSend()}
      />

      <AdminToast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
