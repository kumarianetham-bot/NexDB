import { useOutletContext } from "react-router-dom";
import { X, Zap, Sparkles, Copy, ShieldCheck } from "lucide-react";
import Topbar from "../components/Topbar";

export default function OptimizationSuggestion() {
  const { openMobileSidebar } = useOutletContext();
  return (
    <>
      <Topbar onMenuClick={openMobileSidebar} crumb={<span>Workspace &gt; Optimization Suggestion</span>} />

        <main className="flex-1 overflow-y-auto scroll-thin p-6 space-y-5">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="text-[10px] font-mono text-signal-bright border border-signal/40 bg-signal/10 rounded-full px-2 py-1">AI SUGGESTION · SUG-0842-X</span>
              <h1 className="font-display text-2xl font-semibold mt-3">
                Optimize index for <span className="text-signal-bright">orders.created_at</span>
              </h1>
              <p className="text-ink-dim text-sm mt-1 max-w-xl">A missing index on the timestamp column is causing sequential scans on the 'orders' table during reporting queries.</p>
            </div>
            <div className="flex gap-2">
              <button className="flex items-center gap-1.5 text-sm border border-base-border rounded-lg px-3 py-2 text-ink-mid hover:text-ink-hi transition">
                <X size={14} /> Dismiss
              </button>
              <button className="flex items-center gap-1.5 text-sm bg-nexdb-gradient text-[#050709] font-medium rounded-lg px-3 py-2 shadow-glow-signal hover:brightness-110 transition">
                <Zap size={14} /> Apply Optimization
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <h3 className="text-sm font-medium mb-4">Estimated Gains</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-ink-mid mb-1"><span>Query Latency</span><span className="text-structure font-mono">-84%</span></div>
                  <div className="h-1.5 rounded-full bg-base-surface2"><div className="h-full w-[84%] rounded-full bg-structure" /></div>
                  <div className="flex justify-between text-[11px] text-ink-dim mt-1 font-mono"><span>1,240ms (before)</span><span>198ms (after)</span></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-ink-mid mb-1"><span>CPU Utilization</span><span className="text-structure font-mono">-62%</span></div>
                  <div className="h-1.5 rounded-full bg-base-surface2"><div className="h-full w-[62%] rounded-full bg-signal" /></div>
                </div>
              </div>
            </div>

            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-signal-bright" />
                <h3 className="text-sm font-medium">AI Rationale &amp; Analysis</h3>
              </div>
              <p className="text-xs text-ink-dim leading-relaxed">
                Query patterns over the last 72 hours show frequent <span className="font-mono text-signal-bright">SELECT</span> operations filtering by <span className="font-mono text-structure">created_at</span> in range queries. Postgres is forced into a sequential scan on 4.2M rows, causing high I/O wait and cache churn.
              </p>
              <div className="mt-3 border-l-2 border-signal pl-3">
                <p className="text-xs font-medium text-ink-hi">Key discovery</p>
                <p className="text-xs text-ink-dim mt-0.5">A B-Tree index on this column reduces lookup complexity from O(n) to O(log n).</p>
              </div>
              <div className="flex gap-2 mt-3">
                <span className="text-[10px] font-mono text-structure border border-structure/40 bg-structure/10 rounded-full px-2 py-0.5">Read Intensive</span>
                <span className="text-[10px] font-mono text-signal-bright border border-signal/40 bg-signal/10 rounded-full px-2 py-0.5">Write Impact Low</span>
              </div>
            </div>
          </div>

          <div className="bg-base-surface border border-base-border rounded-xl2 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-base-border">
              <span className="text-xs uppercase tracking-wide text-ink-dim">Proposed Changes</span>
              <button className="text-ink-dim hover:text-ink-hi"><Copy size={14} /></button>
            </div>
            <div className="grid md:grid-cols-2 divide-x divide-base-border font-mono text-xs">
              <pre className="p-5 overflow-x-auto leading-6 text-ink-mid">{`CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  amount DECIMAL(12,2),
  created_at TIMESTAMP WITH TIME ZONE
);

-- No secondary indexes found`}</pre>
              <pre className="p-5 overflow-x-auto leading-6 text-ink-hi bg-structure/5">{`CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  amount DECIMAL(12,2),
  created_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_orders_created_at
  ON orders(created_at DESC);`}</pre>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-base-surface border border-base-border rounded-xl2 p-4">
              <p className="text-[11px] uppercase tracking-wide text-ink-dim">Storage Impact</p>
              <p className="font-display text-xl font-semibold mt-1">+142 MB</p>
              <p className="text-[11px] text-ink-dim mt-1">~3.4% increase in table footprint.</p>
            </div>
            <div className="bg-base-surface border border-base-border rounded-xl2 p-4">
              <p className="text-[11px] uppercase tracking-wide text-ink-dim">Write Overhead</p>
              <p className="font-display text-xl font-semibold mt-1">~0.4ms</p>
              <p className="text-[11px] text-ink-dim mt-1">Negligible latency added to INSERTs.</p>
            </div>
            <div className="bg-base-surface border border-base-border rounded-xl2 p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-ink-dim">
                <ShieldCheck size={12} className="text-structure" /> Reliability Score
              </div>
              <p className="font-display text-xl font-semibold mt-1 text-structure">High (98%)</p>
              <p className="text-[11px] text-ink-dim mt-1">Based on 1.2k similar query patterns.</p>
            </div>
          </div>
        </main>
    </>
  );
}