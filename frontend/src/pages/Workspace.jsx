import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate, useOutletContext, Link } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  Play, Sparkles, FileCode2, Braces, Info, AlertTriangle, ShieldAlert,
  Upload, Download, TerminalSquare, Send, PanelBottomClose, PanelBottomOpen,
  PanelLeftClose, PanelLeftOpen, PanelRightOpen, X, UserPlus, Lock, Globe2,
  Columns2, RefreshCw, Table2, ArrowLeft,
} from "lucide-react";
import Topbar from "../components/Topbar";
import SchemaCanvas from "../components/SchemaCanvas";
import { useLang } from "../i18n/LanguageContext";
import { schemaFromSql } from "../utils/sqlSchema";
import { getDeb, syncMonaco, executeSql } from "../api/debs";
import { reviewSql, chatWithAi } from "../api/ai";
import { ApiError } from "../api/client";

const toneForSeverity = {
  low: { text: "text-signal-bright", tag: "text-signal-bright border-signal/40 bg-signal/10", Icon: Info },
  medium: { text: "text-amber", tag: "text-amber border-amber/40 bg-amber/10", Icon: AlertTriangle },
  high: { text: "text-danger", tag: "text-danger border-danger/40 bg-danger/10", Icon: ShieldAlert },
  critical: { text: "text-danger", tag: "text-danger border-danger/40 bg-danger/10", Icon: ShieldAlert },
};

const blankTemplate = (title) => `-- ${title}
-- Start writing your schema. NexDB AI will review it as you type.

CREATE TABLE example (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
`;

// Local safety net: the backend's real SQL-content storage isn't fully wired up yet (no
// CLOUDINARY_URL configured, so sql_ddl_url never becomes a fetchable link) — meaning a
// page refresh currently loses typed work. This caches every keystroke to the browser
// immediately (synchronous, no debounce) per Deb, so a refresh never loses anything even
// while the backend catches up. Remove this once the real content round-trip is confirmed
// working end-to-end.
const draftKey = (id) => `nexdb_deb_draft_${id}`;
const readDraft = (id) => localStorage.getItem(draftKey(id));
const writeDraft = (id, code) => {
  try {
    localStorage.setItem(draftKey(id), code);
  } catch {
    /* ignore quota errors */
  }
};

const AUTOSAVE_DELAY_MS = 1500;

export default function Workspace() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const { debId } = useParams();
  const navigate = useNavigate();

  const [loadState, setLoadState] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [deb, setDeb] = useState(null);
  const [code, setCode] = useState("");
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error

  const [viewMode, setViewMode] = useState("split"); // 'editor' | 'split' | 'canvas' | 'results'
  const [treeOpen, setTreeOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const [review, setReview] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");

  const [messages, setMessages] = useState([
    { role: "assistant", content: "Ask me to explain, optimize, or generate schema changes — I can see your current file." },
  ]);
  const [input, setInput] = useState("");
  const [chatSending, setChatSending] = useState(false);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const autosaveTimer = useRef(null);
  const schema = useMemo(() => schemaFromSql(code), [code]);

  // Load the Deb from the real backend when the id changes.
  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");
    (async () => {
      try {
        const data = await getDeb(debId);
        if (cancelled) return;
        setDeb(data);

        // Local draft wins if we have one — the backend's real SQL-content storage isn't
        // fully wired up yet, so this is the only reliably persisted copy right now.
        const draft = readDraft(debId);
        if (draft !== null) {
          setCode(draft);
          setLoadState("ready");
          return;
        }

        // No local draft (e.g. first time opening this Deb on this device/browser) — try
        // the backend's stored content if it looks like a real, fetchable URL; otherwise
        // start from a blank template. If the fetch fails (e.g. CORS on the storage host),
        // we fall back too.
        let initialCode = blankTemplate(data.title);
        if (data.sql_ddl_url && /^https?:\/\//.test(data.sql_ddl_url)) {
          try {
            const res = await fetch(data.sql_ddl_url);
            if (res.ok) {
              const text = await res.text();
              if (text.trim()) initialCode = text;
            }
          } catch {
            // Fall back to the blank template silently — this is a best-effort load.
          }
        }
        setCode(initialCode);
        setLoadState("ready");
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof ApiError ? err.message : "Couldn't load this Deb.");
          setLoadState("error");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [debId]);

  // Cache to the browser on every change, immediately — this is what actually protects
  // against losing work on refresh (the debounced backend autosave below is best-effort).
  useEffect(() => {
    if (loadState !== "ready") return;
    writeDraft(debId, code);
  }, [code, debId, loadState]);

  // Autosave: push the latest SQL to the backend a beat after typing stops, rather than on
  // every keystroke.
  useEffect(() => {
    if (loadState !== "ready") return;
    setSaveState("saving");
    clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(async () => {
      try {
        await syncMonaco(debId, code);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(autosaveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, debId, loadState]);

  const runAiReview = useCallback(async () => {
    setReviewLoading(true);
    setReviewError("");
    try {
      const data = await reviewSql(code, debId);
      setReview(data);
    } catch (err) {
      setReviewError(err instanceof ApiError ? err.message : "AI review failed.");
    } finally {
      setReviewLoading(false);
    }
  }, [code, debId]);

  // Run the AI review once, the first time the Deb finishes loading.
  useEffect(() => {
    if (loadState === "ready") runAiReview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadState]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || chatSending) return;
    const userMsg = { role: "user", content: input };
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setChatSending(true);
    try {
      const { reply } = await chatWithAi(userMsg.content, history, debId);
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", content: err instanceof ApiError ? err.message : "Sorry, I couldn't respond just now." }]);
    } finally {
      setChatSending(false);
    }
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCode(String(ev.target.result));
    reader.readAsText(file);
  };

  const handleExport = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deb?.title || "schema"}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const goInviteInTeam = () => {
    navigate("/team", { state: { openInvite: true, fromDeb: deb?.title } });
  };

  const runQuery = async () => {
    setRunning(true);
    setRunError("");
    setViewMode("results");
    try {
      const data = await executeSql(debId, code);
      setResults(data);
    } catch (err) {
      setRunError(err instanceof ApiError ? err.message : "Query failed to run.");
    } finally {
      setRunning(false);
    }
  };

  if (loadState === "loading") {
    return (
      <>
        <Topbar onMenuClick={openMobileSidebar} crumb={<span>{t.nav.workspace}</span>} />
        <main className="flex-1 flex items-center justify-center">
          <span className="w-6 h-6 rounded-full border-2 border-signal/30 border-t-signal animate-spin" />
        </main>
      </>
    );
  }

  if (loadState === "error") {
    return (
      <>
        <Topbar onMenuClick={openMobileSidebar} crumb={<span>{t.nav.workspace}</span>} />
        <main className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-4 py-3">{loadError}</p>
          <Link to="/dashboard" className="flex items-center gap-1.5 text-sm text-signal-bright hover:underline">
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <Topbar
        onMenuClick={openMobileSidebar}
        crumb={
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate">{deb?.title}</span>
            <span className={`hidden sm:flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
              deb?.visibility === "public" ? "text-structure border-structure/40 bg-structure/10" : "text-ink-mid border-base-border"
            }`}>
              {deb?.visibility === "public" ? <Globe2 size={10} /> : <Lock size={10} />}
              {deb?.visibility}
            </span>
            <span className="hidden md:inline text-[10px] font-mono text-ink-dim">
              {saveState === "saving" && "Saving…"}
              {saveState === "saved" && "Saved"}
              {saveState === "error" && "Save failed"}
            </span>
          </div>
        }
      />

      <div className="flex-1 flex min-h-0 relative">
        <div className={`${treeOpen ? "w-48" : "w-12"} shrink-0 border-r border-base-border bg-base-surface hidden md:flex flex-col transition-all duration-150 overflow-hidden`}>
          <button
            onClick={() => setTreeOpen((o) => !o)}
            className="flex items-center gap-2 px-3.5 py-3 text-ink-dim hover:text-ink-hi transition shrink-0"
            title={treeOpen ? "Collapse file tree" : "Expand file tree"}
          >
            {treeOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            {treeOpen && <span className="text-[10px] uppercase tracking-widest font-mono">Files</span>}
          </button>

          <div className="px-2 space-y-0.5 text-sm">
            <div
              title={`${deb?.title}.sql`}
              className={`flex items-center gap-2 rounded-md bg-nexdb-gradient-soft border border-signal/30 text-ink-hi ${treeOpen ? "px-2.5 py-2" : "justify-center py-2"}`}
            >
              <FileCode2 size={15} className="text-signal-bright shrink-0" />
              {treeOpen && <span className="truncate">{deb?.title}.sql</span>}
            </div>
          </div>

          <div className="mt-auto p-2 space-y-1.5">
            <input ref={fileInputRef} type="file" accept=".sql,.txt" className="hidden" onChange={handleImport} />
            <button
              onClick={() => fileInputRef.current?.click()}
              title={t.workspace.import}
              className={`w-full flex items-center gap-2 text-xs text-ink-mid border border-base-border rounded-lg hover:border-signal/50 hover:text-ink-hi transition ${treeOpen ? "px-3 py-2" : "justify-center py-2"}`}
            >
              <Upload size={13} /> {treeOpen && t.workspace.import}
            </button>
            <button
              onClick={handleExport}
              title={t.workspace.export}
              className={`w-full flex items-center gap-2 text-xs text-ink-mid border border-base-border rounded-lg hover:border-structure/50 hover:text-ink-hi transition ${treeOpen ? "px-3 py-2" : "justify-center py-2"}`}
            >
              <Download size={13} /> {treeOpen && t.workspace.export}
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="h-11 border-b border-base-border flex items-center justify-between px-3 sm:px-4 bg-base-surface shrink-0 gap-2">
            <span className="text-xs font-mono text-ink-mid truncate">{deb?.title}.sql</span>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={goInviteInTeam} className="flex items-center gap-1.5 text-xs text-ink-mid hover:text-ink-hi transition">
                <UserPlus size={14} /> <span className="hidden sm:inline">Invite</span>
              </button>

              <div className="flex items-center gap-0.5 border border-base-border rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode("editor")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${viewMode === "editor" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"}`}
                >
                  <FileCode2 size={13} /> <span className="hidden sm:inline">Editor</span>
                </button>
                <button
                  onClick={() => setViewMode("split")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${viewMode === "split" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"}`}
                >
                  <Columns2 size={13} /> <span className="hidden sm:inline">Split</span>
                </button>
                <button
                  onClick={() => setViewMode("canvas")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${viewMode === "canvas" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"}`}
                >
                  <PanelBottomOpen size={13} /> <span className="hidden sm:inline">Canvas</span>
                </button>
                <button
                  onClick={() => setViewMode("results")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${viewMode === "results" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"}`}
                >
                  <Table2 size={13} /> <span className="hidden sm:inline">Results</span>
                </button>
              </div>

              <button onClick={() => setAiOpen(true)} className="flex items-center gap-1.5 text-xs text-ink-mid hover:text-ink-hi transition xl:hidden">
                <PanelRightOpen size={14} /> {t.workspace.aiReview}
              </button>
              <button
                onClick={runQuery}
                disabled={running}
                className="flex items-center gap-1.5 text-xs font-medium bg-nexdb-gradient text-[#050709] rounded-md px-3 py-1.5 hover:brightness-110 transition disabled:opacity-70"
              >
                {running ? <span className="w-3 h-3 rounded-full border-2 border-[#050709]/30 border-t-[#050709] animate-spin" /> : <Play size={13} />}
                <span className="hidden sm:inline">{t.workspace.runQuery}</span>
              </button>
            </div>
          </div>

          {(viewMode === "editor" || viewMode === "split") && (
            <div className={viewMode === "split" ? "h-1/2 min-h-0" : "flex-1 min-h-0"}>
              <Editor
                height="100%"
                defaultLanguage="sql"
                theme="vs-dark"
                value={code}
                onChange={(v) => setCode(v ?? "")}
                options={{ fontSize: 13, fontFamily: "JetBrains Mono, monospace", minimap: { enabled: false }, padding: { top: 14 }, scrollBeyondLastLine: false }}
              />
            </div>
          )}

          {viewMode === "canvas" && (
            <div className="flex-1 min-h-0">
              <SchemaCanvas schema={schema} />
            </div>
          )}
          {viewMode === "split" && (
            <div className="h-1/2 border-t border-base-border min-h-0">
              <SchemaCanvas schema={schema} />
            </div>
          )}

          {viewMode === "results" && (
            <div className="flex-1 min-h-0 overflow-auto p-4">
              {runError && <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2 mb-3">{runError}</p>}
              {!runError && results && (
                <>
                  {results.message && <p className="text-xs text-ink-dim font-mono mb-3">{results.message}</p>}
                  {results.columns.length > 0 ? (
                    <table className="w-full text-xs font-mono border-collapse">
                      <thead>
                        <tr>
                          {results.columns.map((c) => (
                            <th key={c} className="text-left border-b border-base-border px-3 py-2 text-ink-dim">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {results.rows.map((row, i) => (
                          <tr key={i} className="border-b border-base-border/50">
                            {results.columns.map((c) => (
                              <td key={c} className="px-3 py-2 text-ink-hi">{String(row[c] ?? "")}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-xs text-ink-dim">{results.row_count} row(s) affected.</p>
                  )}
                </>
              )}
              {!runError && !results && <p className="text-xs text-ink-dim">Run a query to see results here.</p>}
            </div>
          )}
        </div>

        {aiOpen && <div className="fixed inset-0 z-30 bg-black/50 xl:hidden" onClick={() => setAiOpen(false)} />}
        <div
          className={`fixed inset-y-0 right-0 z-40 w-[320px] sm:w-[340px] transform transition-transform duration-200
            ${aiOpen ? "translate-x-0" : "translate-x-full"}
            xl:static xl:translate-x-0 xl:z-auto xl:w-[320px] 2xl:w-[340px]
            shrink-0 border-l border-base-border bg-base-surface flex flex-col min-h-0`}
        >
          <div className="h-11 border-b border-base-border flex items-center justify-between px-4 shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-signal-bright" />
              <span className="text-sm font-medium">{t.workspace.aiReview}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={runAiReview} disabled={reviewLoading} className="text-ink-dim hover:text-ink-hi transition" title="Re-run AI review">
                <RefreshCw size={13} className={reviewLoading ? "animate-spin" : ""} />
              </button>
              <button onClick={() => setAiOpen(false)} className="text-ink-dim hover:text-ink-hi xl:hidden">
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scroll-thin p-3 space-y-3">
            {reviewError && <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2">{reviewError}</p>}
            {review && (
              <div className="flex items-center justify-between text-xs bg-base-surface2 border border-base-border rounded-lg px-3 py-2">
                <span className="text-ink-dim">Health score</span>
                <span className={`font-mono font-semibold ${review.health_score >= 70 ? "text-structure" : "text-amber"}`}>{review.health_score}/100</span>
              </div>
            )}
            {review?.issues?.map((item, i) => {
              const tone = toneForSeverity[item.severity] || toneForSeverity.low;
              const Icon = tone.Icon;
              return (
                <div key={i} className="border border-base-border rounded-lg p-3.5 bg-base-surface2">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className={`flex items-center gap-1.5 text-sm font-medium capitalize ${tone.text}`}>
                      <Icon size={14} /> {item.category}
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border uppercase ${tone.tag}`}>{item.severity}</span>
                  </div>
                  <p className="text-xs text-ink-dim leading-relaxed">{item.message}</p>
                  {item.line_hint && <p className="text-[10px] font-mono text-ink-dim/70 mt-1.5">{item.line_hint}</p>}
                </div>
              );
            })}
            {review?.strengths?.length > 0 && (
              <div className="border border-structure/30 bg-structure/5 rounded-lg p-3.5">
                <p className="text-xs font-medium text-structure mb-1.5">Strengths</p>
                <ul className="text-xs text-ink-dim space-y-1 list-disc list-inside">
                  {review.strengths.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
            {!review && !reviewLoading && !reviewError && (
              <p className="text-xs text-ink-dim">No review yet — click the refresh icon above to run one.</p>
            )}
          </div>

          <div className="border-t border-base-border shrink-0">
            <div className="flex items-center gap-2 px-4 py-2 text-xs text-ink-dim font-mono">
              <TerminalSquare size={13} /> nexdb-ai --terminal
            </div>
            <div className="max-h-40 overflow-y-auto scroll-thin px-4 space-y-2 pb-2">
              {messages.map((m, i) => (
                <p key={i} className={`text-xs font-mono leading-relaxed ${m.role === "assistant" ? "text-structure" : "text-ink-hi"}`}>
                  <span className="text-ink-dim">{m.role === "assistant" ? "ai>" : "you>"}</span> {m.content}
                </p>
              ))}
              {chatSending && <p className="text-xs font-mono text-ink-dim">ai&gt; …</p>}
              <div ref={chatEndRef} />
            </div>
            <div className="flex items-center gap-2 p-3 border-t border-base-border">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder={t.workspace.askAI}
                disabled={chatSending}
                className="flex-1 bg-base-surface2 border border-base-border rounded-md px-3 py-2 text-xs font-mono outline-none focus:border-signal transition placeholder:text-ink-dim/60 disabled:opacity-60"
              />
              <button onClick={sendMessage} disabled={chatSending} className="text-signal-bright hover:text-signal-bright/80 disabled:opacity-50">
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
