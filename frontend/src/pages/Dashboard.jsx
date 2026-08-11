import { useState, useEffect } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Filter, Sparkles, TrendingUp, GitCommit, Activity, ChevronRight, Plus, DatabaseZap } from "lucide-react";
import Topbar from "../components/Topbar";
import { useLang } from "../i18n/LanguageContext";
import { getMyDebs } from "../api/debs";
import { ApiError } from "../api/client";

const activity = [
  { who: "Alex M.", action: "pushed to master", detail: "feat: optimize query response for e-commerce-api", time: "2 mins ago" },
  { who: "System", action: "detected anomaly in User Logs", detail: "High latency detected: cluster-ap-southeast-1", time: "45 mins ago" },
  { who: "NexDB AI", action: "suggested a schema update", detail: "Normalization of address_field in CRM database", time: "1 hr ago" },
];

const leaderboard = [
  { name: "Sarah Chen", role: "Query Master", score: 98.2 },
  { name: "Marcus Aurel", role: "Schema Architect", score: 94.5 },
  { name: "Linus T.", role: "DevOps Guru", score: 91.8 },
];

export default function Dashboard() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const [debs, setDebs] = useState([]);
  const [loadingDebs, setLoadingDebs] = useState(true);
  const [debsError, setDebsError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getMyDebs();
        if (!cancelled) setDebs(data);
      } catch (err) {
        if (!cancelled) setDebsError(err instanceof ApiError ? err.message : "Couldn't load your Debs.");
      } finally {
        if (!cancelled) setLoadingDebs(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <Topbar crumb={<span>{t.nav.dashboard}</span>} onMenuClick={openMobileSidebar} />

        <main className="flex-1 overflow-y-auto scroll-thin p-6 grid grid-cols-12 gap-5">
          <div className="col-span-12 xl:col-span-8 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold">{t.dashboard.title}</h1>
                <p className="text-ink-dim text-sm mt-1">{t.dashboard.subtitle}</p>
              </div>
              <button className="flex items-center gap-2 text-sm border border-base-border rounded-lg px-3 py-2 text-ink-mid hover:text-ink-hi hover:border-signal/50 transition">
                <Filter size={14} /> {t.dashboard.filter}
              </button>
            </div>

            {debsError && (
              <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2">{debsError}</p>
            )}

            {loadingDebs ? (
              <div className="grid grid-cols-2 gap-4">
                {[0, 1].map((i) => (
                  <div key={i} className="bg-base-surface border border-base-border rounded-xl2 p-5 h-[132px] animate-pulse" />
                ))}
              </div>
            ) : debs.length === 0 ? (
              <div className="border border-dashed border-base-border rounded-xl2 p-8 flex flex-col items-center text-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright">
                  <DatabaseZap size={18} />
                </div>
                <p className="text-sm font-medium">No Debs yet</p>
                <p className="text-xs text-ink-dim max-w-xs">Click "New Query" in the sidebar to create your first database schema.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {debs.map((d) => (
                  <Link
                    to={`/workspace/${d.debid}`}
                    key={d.debid}
                    className="bg-base-surface border border-base-border rounded-xl2 p-5 hover:border-signal/40 transition group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright">
                        <Activity size={16} />
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${d.health_score >= 70 ? "text-structure border-structure/40 bg-structure/10" : "text-amber border-amber/40 bg-amber/10"}`}>
                        HEALTH {d.health_score ?? "—"}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold mt-4 group-hover:text-signal-bright transition truncate">{d.title}</h3>
                    <p className="text-xs text-ink-dim mt-1 truncate">{d.description || "No description"}</p>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-base-border">
                      <span className="text-xs font-mono text-ink-dim capitalize">{d.visibility}</span>
                      <ChevronRight size={14} className="text-ink-dim group-hover:text-signal-bright transition" />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 bg-base-surface border border-base-border rounded-xl2 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-sm">{t.dashboard.teamActivity}</h3>
                  <span className="text-xs text-structure font-mono">+12.4% velocity</span>
                </div>
                <div className="flex items-end gap-2 h-32">
                  {[38, 55, 30, 78, 45, 40, 62].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-signal/70 to-structure/70" style={{ height: `${h}%` }} />
                  ))}
                </div>
                <p className="text-[11px] text-ink-dim mt-3 font-mono">Last 24 hours</p>
              </div>

              <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
                <div className="flex items-center gap-2 text-ink-dim text-xs mb-1">
                  <GitCommit size={13} /> {t.dashboard.commits}
                </div>
                <p className="font-display text-3xl font-semibold">842</p>
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-ink-mid">Data Quality Fixes</span><span className="text-ink-hi font-mono">42</span></div>
                  <div className="flex justify-between"><span className="text-ink-mid">Schema Migrations</span><span className="text-ink-hi font-mono">18</span></div>
                  <div className="flex justify-between"><span className="text-ink-mid">AI Tuning</span><span className="text-ink-hi font-mono">12</span></div>
                </div>
              </div>
            </div>

            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <h3 className="font-medium text-sm mb-3">{t.dashboard.recentActivity}</h3>
              <div className="space-y-3">
                {activity.map((a, i) => (
                  <div key={i} className="flex items-start gap-3 pb-3 border-b border-base-border last:border-0 last:pb-0">
                    <div className="w-7 h-7 rounded-md bg-base-surface2 border border-base-border flex items-center justify-center text-signal-bright shrink-0 mt-0.5">
                      <Sparkles size={13} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm"><span className="font-medium">{a.who}</span> <span className="text-ink-mid">{a.action}</span></p>
                      <p className="text-xs text-ink-dim font-mono truncate">{a.detail}</p>
                      <p className="text-[11px] text-ink-dim/70 mt-0.5">{a.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-span-12 xl:col-span-4 space-y-5">
            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={15} className="text-signal-bright" />
                <h3 className="font-medium text-sm">{t.dashboard.aiSummary}</h3>
              </div>
              <div className="space-y-3">
                <div className="border-l-2 border-signal pl-3">
                  <p className="text-sm font-medium">Efficiency Boost Found</p>
                  <p className="text-xs text-ink-dim mt-0.5">Indexing "customer_id" on the orders table could reduce query latency by 28%.</p>
                </div>
                <div className="border-l-2 border-amber pl-3">
                  <p className="text-sm font-medium">Redundancy Alert</p>
                  <p className="text-xs text-ink-dim mt-0.5">3 duplicate schemas found in Workspace. Recommend consolidation.</p>
                </div>
              </div>
              <Link
                to="/workspace/suggestion"
                className="w-full mt-4 block text-center text-xs font-medium text-signal-bright border border-signal/30 rounded-lg py-2 hover:bg-signal/10 transition"
              >
                {t.dashboard.viewReport}
              </Link>
            </div>

            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <h3 className="font-medium text-sm mb-4 flex items-center gap-2">
                <TrendingUp size={15} className="text-structure" /> {t.dashboard.leaderboard}
              </h3>
              <div className="space-y-3">
                {leaderboard.map((p, i) => (
                  <div key={p.name} className="flex items-center gap-3">
                    <span className="text-xs font-mono text-ink-dim w-4">{String(i + 1).padStart(2, "0")}</span>
                    <div className="w-8 h-8 rounded-full bg-nexdb-metal shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{p.name}</p>
                      <p className="text-[11px] text-ink-dim truncate">{p.role}</p>
                    </div>
                    <span className="text-sm font-mono text-structure">{p.score}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <h3 className="font-medium text-sm mb-4">{t.dashboard.systemHealth}</h3>
              <div className="space-y-4 text-xs">
                {[
                  { label: "CPU Usage", value: "24%", pct: 24, color: "bg-signal" },
                  { label: "Memory Leakage", value: "Low", pct: 12, color: "bg-structure" },
                  { label: "Network Latency", value: "14ms", pct: 18, color: "bg-signal-bright" },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between mb-1.5 text-ink-mid">
                      <span>{s.label}</span><span className="font-mono text-ink-hi">{s.value}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-base-surface2 overflow-hidden">
                      <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
    </>
  );
}