"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  UserRound,
  X,
} from "lucide-react";
import MiniSpinner from "@/components/admin/MiniSpinner";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import AdminToast from "@/components/admin/AdminToast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { useAdminToast } from "@/components/admin/useAdminToast";
import VendorReviewConversation from "@/components/vendor/VendorReviewConversation";

type VendorSummary = {
  id: string;
  profile_id: string;
  store_name: string;
  slug: string;
  status: string;
  created_at: string;
  whatsapp_phone: string | null;
  rejection_reason: string | null;
  logo_url?: string | null;
  brand_color?: string | null;
  tagline?: string | null;
};
type Detail = {
  personal: Record<string, unknown> | null;
  company: Record<string, unknown> | null;
  profile: Record<string, unknown> | null;
};
type VendorDocument = {
  id: string;
  doc_type: string;
  file_name: string;
  uploaded_at: string;
};

const vendorReviewSchema = z.object({
  reason: z.string().trim().min(1, "A review reason is required.").max(1000, "Keep the review note under 1,000 characters."),
});
type VendorReviewValues = z.infer<typeof vendorReviewSchema>;

export default function VendorReviewPanel({
  vendor,
  onClose,
  onStatusUpdate,
}: {
  vendor: VendorSummary;
  onClose: () => void;
  onStatusUpdate: (
    status: "approved" | "rejected" | "suspended",
    reason?: string,
  ) => Promise<boolean>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [detail, setDetail] = useState<Detail>({
    personal: null,
    company: null,
    profile: null,
  });
  const [documents, setDocuments] = useState<VendorDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState<"approved" | "rejected" | "suspended" | null>(null);
  const { toast, showToast, dismissToast } = useAdminToast();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<VendorReviewValues>({
    resolver: zodResolver(vendorReviewSchema),
    defaultValues: { reason: vendor.rejection_reason || "" },
  });
  const reason = watch("reason");

  useEffect(() => {
    let active = true;
    void Promise.all([
      supabase
        .from("vendor_personal_details")
        .select("full_name, phone, email, gender, created_at")
        .eq("vendor_id", vendor.id)
        .maybeSingle(),
      supabase
        .from("vendor_companies")
        .select(
          "company_name, cac_number, business_type, address, city, state, phone, email, website, categories",
        )
        .eq("vendor_id", vendor.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, email, phone, gender, avatar_url")
        .eq("id", vendor.profile_id)
        .maybeSingle(),
      supabase
        .from("vendor_documents")
        .select("id, doc_type, file_name, uploaded_at")
        .eq("vendor_id", vendor.id)
        .order("uploaded_at", { ascending: false }),
    ]).then(([personal, company, profile, docs]) => {
      if (!active) return;
      const failed = [personal, company, profile, docs].find(
        (result) => result.error,
      );
      if (failed?.error) showToast("error", failed.error.message);
      setDetail({
        personal: personal.data,
        company: company.data,
        profile: profile.data,
      });
      setDocuments((docs.data || []) as VendorDocument[]);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [showToast, supabase, vendor.id, vendor.profile_id]);

  const action = async (status: "approved" | "rejected" | "suspended") => {
    if ((status === "rejected" || status === "suspended") && !reason.trim()) {
      showToast("error", `Enter a reason before ${status === "rejected" ? "rejecting" : "suspending"} this vendor.`);
      return;
    }
    setSaving(true);
    try {
      if (await onStatusUpdate(status, reason.trim())) onClose();
      else setConfirmStatus(null);
    } catch (actionError) {
      setConfirmStatus(null);
      showToast(
        "error",
        actionError instanceof Error
          ? actionError.message
          : "Could not update vendor status.",
      );
    } finally {
      setSaving(false);
    }
  };

  const company = detail.company || {};
  const personal = detail.personal || {};
  const profile = detail.profile || {};
  const categories = Array.isArray(company.categories)
    ? (company.categories as string[])
    : [];
  const value = (row: Record<string, unknown>, key: string) =>
    String(row[key] ?? "").trim() || "Not provided";
  const detailTile = (Icon: LucideIcon, label: string, text: string) => (
    <div className="flex min-w-0 gap-2 rounded-xl bg-slate-50 p-3">
      <Icon size={15} className="mt-0.5 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-xs font-semibold capitalize text-slate-700">
          {text}
        </p>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/50 p-2 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-review-title"
        className="relative flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-50"
              style={{ border: `2px solid ${vendor.brand_color || "#1d4ed8"}` }}
            >
              {vendor.logo_url ? (
                <img
                  src={vendor.logo_url}
                  alt=""
                  className="h-full w-full object-contain"
                />
              ) : (
                <Store
                  size={20}
                  style={{ color: vendor.brand_color || "#1d4ed8" }}
                />
              )}
            </span>
            <div className="min-w-0">
              <h2
                id="vendor-review-title"
                className="truncate text-base font-black text-[#0b1b3f] sm:text-lg"
              >
                {vendor.store_name}
              </h2>
              <p className="truncate text-[10px] text-slate-400">
                Vendor application · {vendor.status}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close vendor details"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {vendor.tagline && (
            <p className="text-sm text-slate-600">{vendor.tagline}</p>
          )}
          {loading ? (
            <div className="grid min-h-40 place-items-center">
              <MiniSpinner size={20} className="text-blue-600" />
            </div>
          ) : (
            <>
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  <UserRound size={14} /> Owner / primary contact
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {detailTile(
                    UserRound,
                    "Full name",
                    value(personal, "full_name") !== "Not provided"
                      ? value(personal, "full_name")
                      : value(profile, "full_name"),
                  )}
                  {detailTile(
                    Mail,
                    "Email",
                    value(personal, "email") !== "Not provided"
                      ? value(personal, "email")
                      : value(profile, "email"),
                  )}
                  {detailTile(
                    Phone,
                    "Phone",
                    value(personal, "phone") !== "Not provided"
                      ? value(personal, "phone")
                      : value(profile, "phone"),
                  )}
                  {detailTile(
                    UserRound,
                    "Gender",
                    value(personal, "gender") !== "Not provided"
                      ? value(personal, "gender")
                      : value(profile, "gender"),
                  )}
                </div>
              </section>
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  <Building2 size={14} /> Business details
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {detailTile(
                    Building2,
                    "Business name",
                    value(company, "company_name"),
                  )}
                  {detailTile(
                    ShieldCheck,
                    "CAC number",
                    value(company, "cac_number"),
                  )}
                  {detailTile(
                    Store,
                    "Registration type",
                    value(company, "business_type"),
                  )}
                  {detailTile(Mail, "Business email", value(company, "email"))}
                  {detailTile(
                    Phone,
                    "Business phone / WhatsApp",
                    value(company, "phone"),
                  )}
                  {detailTile(
                    MapPin,
                    "Address",
                    [company.address, company.city, company.state]
                      .filter(Boolean)
                      .join(", ") || "Not provided",
                  )}
                </div>
                {categories.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {categories.map((category) => (
                      <span
                        key={category}
                        className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700"
                      >
                        {category}
                      </span>
                    ))}
                  </div>
                )}
                <a
                  href="https://icrp.cac.gov.ng/public-search/"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700"
                >
                  Check CAC public register <ExternalLink size={12} />
                </a>
              </section>
              <section className="rounded-xl border border-slate-100 p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                    Store appearance
                  </h3>
                  <span
                    className="h-6 w-6 rounded-full border border-black/10"
                    style={{ backgroundColor: vendor.brand_color || "#1d4ed8" }}
                    title={vendor.brand_color || "#1d4ed8"}
                  />
                </div>
                <p className="mt-2 text-[10px] text-slate-500">
                  Brand color: {vendor.brand_color || "#1d4ed8"}
                </p>
                {vendor.logo_url && (
                  <img
                    src={vendor.logo_url}
                    alt={`${vendor.store_name} logo`}
                    className="mt-3 h-16 max-w-40 rounded-lg border border-slate-100 object-contain p-2"
                  />
                )}
              </section>
              <section>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  CAC documents
                </h3>
                {documents.length ? (
                  <div className="space-y-2">
                    {documents.map((document) => (
                      <a
                        key={document.id}
                        href={`/api/super-admin/vendors/${vendor.id}/documents/${document.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        <span className="min-w-0 truncate">
                          {document.file_name}
                        </span>
                        <span className="shrink-0 text-[10px] capitalize text-slate-400">
                          {document.doc_type.replaceAll("_", " ")}
                        </span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                    No CAC certificate uploaded yet. The vendor can add it later
                    from their signed-in application page.
                  </p>
                )}
              </section>
            </>
          )}
          <VendorReviewConversation vendorId={vendor.id} role="super_admin"/>
          {(vendor.status === "rejected" || vendor.status === "suspended") && vendor.rejection_reason && (
            <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
              Techware’s note: {vendor.rejection_reason}
            </p>
          )}
          {(vendor.status === "pending" || vendor.status === "approved") && (
            <label className="block text-xs font-bold text-slate-700">
              {vendor.status === "pending" ? "Review note" : "Suspension reason"}{" "}
              <span className="font-normal text-slate-400">
                (required when rejecting or suspending)
              </span>
              <textarea
                {...register("reason")}
                rows={2}
                maxLength={1000}
                className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                placeholder={vendor.status === "pending" ? "Explain what the vendor needs to correct." : "Explain why this vendor account is being suspended."}
              />
              {errors.reason && <span className="mt-1 block font-normal text-rose-600">{errors.reason.message}</span>}
            </label>
          )}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/70 p-3 sm:p-4">
          {vendor.status === "pending" && (
            <>
              <button
                disabled={saving || loading}
                onClick={() => void handleSubmit(() => setConfirmStatus("rejected"), () => showToast("error", "Enter a reason before rejecting this application."))()}
                className="h-9 rounded-lg border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 disabled:opacity-50"
              >
                Reject
              </button>
              <button
                disabled={saving || loading}
                onClick={() => setConfirmStatus("approved")}
                className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white disabled:opacity-50"
              >
                Approve vendor
              </button>
            </>
          )}
          {vendor.status === "approved" && (
            <button
              disabled={saving || loading}
              onClick={() => void handleSubmit(() => setConfirmStatus("suspended"), () => showToast("error", "Enter a reason before suspending this vendor."))()}
              className="h-9 rounded-lg bg-amber-600 px-3 text-xs font-bold text-white disabled:opacity-50"
            >
              Suspend vendor
            </button>
          )}
          {(vendor.status === "suspended" || vendor.status === "rejected") && (
            <button
              disabled={saving || loading}
              onClick={() => setConfirmStatus("approved")}
              className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white disabled:opacity-50"
            >
              Reactivate vendor
            </button>
          )}
          <button
            disabled={saving}
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 disabled:opacity-50"
          >
            Close
          </button>
        </footer>
        {saving && (
          <div className="absolute inset-0 grid place-items-center bg-white/60">
            <MiniSpinner size={20} className="text-blue-600" />
          </div>
        )}
      </section>
      <AdminToast toast={toast} onDismiss={dismissToast}/>
      <ConfirmDialog
        open={Boolean(confirmStatus)}
        title={confirmStatus === "approved" ? `Approve ${vendor.store_name}?` : confirmStatus === "rejected" ? `Reject ${vendor.store_name}?` : `Suspend ${vendor.store_name}?`}
        message={confirmStatus === "approved" ? "This vendor will be able to access their dashboard and publish products." : confirmStatus === "rejected" ? `This application will be marked as rejected. Reason: ${reason.trim()}` : "This vendor will lose access to selling until you reactivate the account."}
        confirmLabel={confirmStatus === "approved" ? "Approve vendor" : confirmStatus === "rejected" ? "Reject application" : "Suspend vendor"}
        loadingLabel="Updating…"
        confirmClassName={confirmStatus === "approved" ? "bg-emerald-600 hover:bg-emerald-700" : confirmStatus === "suspended" ? "bg-amber-600 hover:bg-amber-700" : "bg-rose-600 hover:bg-rose-700"}
        loading={saving}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={() => { if (confirmStatus) void action(confirmStatus); }}
      />
    </div>
  );
}
