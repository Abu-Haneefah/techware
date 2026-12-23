"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import AdminToast from "@/components/admin/AdminToast";
import { useAdminToast } from "@/components/admin/useAdminToast";
import { createClient } from "@/lib/supabase/client";

export interface SystemLog {
  id: string;
  created_at: string;
  level: "debug" | "info" | "warning" | "error" | "critical";
  category: string;
  message: string;
  user_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  related_entity_type: string | null;
  related_entity_id: string | null;
}

interface LogProfile {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
}

const LEVELS: Array<"all" | SystemLog["level"]> = [
  "all",
  "critical",
  "error",
  "warning",
  "info",
  "debug",
];

const levelColor = (level: SystemLog["level"]) => {
  const colors: Record<SystemLog["level"], string> = {
    critical: "bg-rose-50 text-rose-700 ring-rose-100",
    error: "bg-rose-50 text-rose-700 ring-rose-100",
    warning: "bg-amber-50 text-amber-700 ring-amber-100",
    info: "bg-blue-50 text-blue-700 ring-blue-100",
    debug: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return colors[level] || colors.info;
};

function LevelIcon({ level }: { level: SystemLog["level"] }) {
  if (level === "critical" || level === "error") {
    return <AlertCircle size={12} />;
  }
  if (level === "warning") {
    return <AlertTriangle size={12} />;
  }
  if (level === "debug") {
    return <ShieldCheck size={12} />;
  }
  return <Info size={12} />;
}

const levelName = (level: string) =>
  level.charAt(0).toUpperCase() + level.slice(1);

const formatTimestamp = (value: string) =>
  new Date(value).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatFullTimestamp = (value: string) =>
  new Date(value).toLocaleString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export default function Logs({ search = "" }: { search?: string }) {
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [profilesById, setProfilesById] = useState<Record<string, LogProfile>>(
    {},
  );
  const [levelFilter, setLevelFilter] = useState<"all" | SystemLog["level"]>(
    "all",
  );
  const [selectedLog, setSelectedLog] = useState<SystemLog | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast, showToast, dismissToast } = useAdminToast();
  const supabase = useMemo(() => createClient(), []);

  const loadProfiles = useCallback(
    async (userIds: string[]) => {
      const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
      if (uniqueIds.length === 0) {
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .in("id", uniqueIds);
      if (data && data.length > 0) {
        setProfilesById((prev) => {
          const next = { ...prev };
          for (const row of data as LogProfile[]) {
            next[row.id] = row;
          }
          return next;
        });
      }
    },
    [supabase],
  );

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from("system_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (fetchError) {
        throw fetchError;
      }
      const rows = (data || []) as SystemLog[];
      setLogs(rows);
      setError(null);
      await loadProfiles(
        rows.map((row) => row.user_id).filter((id): id is string => Boolean(id)),
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch logs";
      setError(message);
      showToast("error", message);
    } finally {
      setLoading(false);
    }
  }, [supabase, showToast, loadProfiles]);

  useEffect(() => {
    void fetchLogs();

    const channel = supabase
      .channel("system_logs_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "system_logs" },
        (payload) => {
          const newLog = payload.new as SystemLog;
          setLogs((prev) => {
            if (prev.some((existing) => existing.id === newLog.id)) {
              return prev;
            }
            return [newLog, ...prev].slice(0, 100);
          });
          if (newLog.user_id) {
            void loadProfiles([newLog.user_id]);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, fetchLogs, loadProfiles]);

  useEffect(() => {
    if (!selectedLog) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedLog(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedLog]);

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      window.setTimeout(
        () => setCopiedId((current) => (current === key ? null : current)),
        1800,
      );
    } catch {
      showToast("error", "Could not copy to clipboard.");
    }
  };

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (levelFilter !== "all" && log.level !== levelFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const user = log.user_id ? profilesById[log.user_id] : undefined;
      return `${log.message} ${log.category} ${log.level} ${log.ip_address || ""} ${log.related_entity_type || ""} ${log.related_entity_id || ""} ${user?.full_name || ""} ${user?.email || ""} ${user?.role || ""}`
        .toLowerCase()
        .includes(query);
    });
  }, [logs, levelFilter, search, profilesById]);

  const selectedProfile = selectedLog?.user_id
    ? profilesById[selectedLog.user_id]
    : undefined;

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,75,.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-extrabold text-[#0b1b3f]">System logs</h3>
            <p className="mt-1 text-xs text-slate-400">
              Latest 100 platform events, sign-ins, warnings, and errors. Click
              any row to view full details.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-50 p-1">
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setLevelFilter(level)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    levelFilter === level
                      ? "bg-[#1d4ed8] text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {levelName(level)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void fetchLogs()}
              disabled={loading}
              aria-label="Refresh logs"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {loading && logs.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-5 py-14 text-sm text-slate-400">
            <Loader2 size={16} className="animate-spin text-blue-600" />
            Loading system logs…
          </div>
        ) : error && logs.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <AlertCircle size={22} className="mx-auto text-rose-500" />
            <p className="mt-2 text-sm font-bold text-[#0b1b3f]">
              Could not load system logs
            </p>
            <p className="mt-1 text-xs text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => void fetchLogs()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <RefreshCw size={13} />
              Try again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Level</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  const user = log.user_id
                    ? profilesById[log.user_id]
                    : undefined;
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="cursor-pointer border-t border-slate-50 transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${levelColor(log.level)}`}
                        >
                          <LevelIcon level={log.level} />
                          {levelName(log.level)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold capitalize text-slate-600">
                        {log.category.replaceAll("_", " ")}
                      </td>
                      <td className="max-w-md px-4 py-3.5 text-slate-700">
                        <p className="line-clamp-2 break-words">{log.message}</p>
                        {log.ip_address && (
                          <p className="mt-1 text-[10px] text-slate-400">
                            IP: {log.ip_address}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {user ? (
                          <div>
                            <p className="font-semibold text-slate-700">
                              {user.full_name || user.email}
                            </p>
                            <p className="mt-0.5 text-[10px] capitalize text-slate-400">
                              {user.role.replaceAll("_", " ")}
                            </p>
                          </div>
                        ) : log.user_id ? (
                          <span className="font-mono text-[10px] text-slate-400">
                            {log.user_id.slice(0, 8)}
                          </span>
                        ) : (
                          <span className="text-slate-300">System</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-400">
                        {formatTimestamp(log.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedLog(log);
                          }}
                          aria-label={`View log details for ${log.category}`}
                          title="View log details"
                          className="inline-grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-400"
                    >
                      {logs.length === 0
                        ? "No system logs recorded yet."
                        : "No logs match the current filter."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedLog && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelectedLog(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="log-details-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-2xl sm:rounded-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${levelColor(selectedLog.level)}`}
                  >
                    <LevelIcon level={selectedLog.level} />
                    {levelName(selectedLog.level)}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold capitalize text-slate-600">
                    {selectedLog.category.replaceAll("_", " ")}
                  </span>
                </div>
                <h2
                  id="log-details-title"
                  className="mt-3 text-xl font-black text-[#0b1b3f]"
                >
                  Log details
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {formatFullTimestamp(selectedLog.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close log details"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Message
              </p>
              <p className="mt-1.5 break-words text-sm leading-6 text-slate-800">
                {selectedLog.message}
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Log ID
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyValue("log-id", selectedLog.id)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:underline"
                  >
                    {copiedId === "log-id" ? (
                      <>
                        <Check size={11} /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={11} /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1 break-all font-mono text-xs text-slate-700">
                  {selectedLog.id}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  ISO timestamp
                </p>
                <p className="mt-1 break-all font-mono text-xs text-slate-700">
                  {selectedLog.created_at}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Account / User
                  </p>
                  {selectedLog.user_id && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyValue("user-id", selectedLog.user_id!)
                      }
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:underline"
                    >
                      {copiedId === "user-id" ? (
                        <>
                          <Check size={11} /> Copied ID
                        </>
                      ) : (
                        <>
                          <Copy size={11} /> Copy ID
                        </>
                      )}
                    </button>
                  )}
                </div>
                {selectedProfile ? (
                  <div className="mt-1">
                    <p className="text-sm font-bold text-slate-800">
                      {selectedProfile.full_name || "Unnamed user"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedProfile.email} ·{" "}
                      <span className="capitalize">
                        {selectedProfile.role.replaceAll("_", " ")}
                      </span>
                    </p>
                    <p className="mt-1 break-all font-mono text-[10px] text-slate-400">
                      {selectedProfile.id}
                    </p>
                  </div>
                ) : selectedLog.user_id ? (
                  <p className="mt-1 break-all font-mono text-xs text-slate-700">
                    {selectedLog.user_id}
                  </p>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    System / anonymous
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  IP address
                </p>
                <p className="mt-1 break-all font-mono text-xs text-slate-700">
                  {selectedLog.ip_address || "Not recorded"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Related entity
                </p>
                {selectedLog.related_entity_type ? (
                  <div className="mt-1">
                    <p className="text-xs font-bold capitalize text-slate-700">
                      {selectedLog.related_entity_type.replaceAll("_", " ")}
                    </p>
                    {selectedLog.related_entity_id && (
                      <p className="mt-0.5 break-all font-mono text-[10px] text-slate-400">
                        {selectedLog.related_entity_id}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">None</p>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  User agent
                </p>
                <p className="mt-1 break-all font-mono text-[11px] leading-5 text-slate-700">
                  {selectedLog.user_agent || "Not recorded"}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      <AdminToast toast={toast} onDismiss={dismissToast} />
    </>
  );
}
