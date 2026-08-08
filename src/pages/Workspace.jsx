import { useState, useRef, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  Play, Sparkles, FileCode2, Braces, Info, AlertTriangle, ShieldAlert,
  Upload, Download, TerminalSquare, Send, PanelBottomClose, PanelBottomOpen,
  PanelLeftClose, PanelLeftOpen, PanelRightOpen, X, UserPlus, Lock, Globe2,
  Columns2, Server,
} from "lucide-react";
import Topbar from "../components/Topbar";
import SchemaCanvas from "../components/SchemaCanvas";
import { useLang } from "../i18n/LanguageContext";
import { defaultSql } from "../data/mock";
import { schemaFromSql } from "../utils/sqlSchema";

const reviewItems = [
  { icon: Info, tone: "signal", title: "Optimization", tag: "INFO", body: "Add indexing to `orders.created_at` for significantly faster execution on date-range queries.", actions: ["accept", "apply"] },
  { icon: ShieldAlert, tone: "danger", title: "Vulnerability", tag: "ERROR", body: "Possible SQL injection point detected in `auth_handler.sql`. Use parameterized queries.", actions: ["review"] },
  { icon: AlertTriangle, tone: "amber", title: "Redundancy", tag: "WARN", body: "Duplicate JOIN on `product_categories` detected in the current schema file.", actions: ["fixAll"] },
];

const toneClasses = {
  signal: { text: "text-signal-bright", tag: "text-signal-bright border-signal/40 bg-signal/10" },
  danger: { text: "text-danger", tag: "text-danger border-danger/40 bg-danger/10" },
  amber: { text: "text-amber", tag: "text-amber border-amber/40 bg-amber/10" },
};

const engineLabels = {
  postgres: "PostgreSQL",
  mysql: "MySQL",
  sqlite: "SQLite",
  sqlserver: "SQL Server",
  mariadb: "MariaDB",
  oracle: "Oracle",
};

const blankDebTemplate = (name, dbType = "postgres") => `-- ${name}  (${engineLabels[dbType] || "PostgreSQL"})
-- Start writing your schema. NexDB AI will review it as you type.

CREATE TABLE example (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
`;

// Workspace fully unmounts when you navigate to another page (Team, Explore, etc.), so plain
// useState alone loses everything — this is what was resetting back to the mock/default schema.
// Persisting to localStorage means the exact same Deb (code, name, engine, visibility) is still
// there when you come back, and even survives a full page refresh.
const STORAGE_KEY = "nexdb_workspace_state";

function readPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Workspace() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const location = useLocation();
  const navigate = useNavigate();

  const persisted = useMemo(() => readPersisted(), []);

  const [code, setCode] = useState(persisted?.code ?? defaultSql);
  const [viewMode, setViewMode] = useState("split"); // 'editor' | 'split' | 'canvas'
  const [treeOpen, setTreeOpen] = useState(false); // collapsed by default: more room to write SQL
  const [aiOpen, setAiOpen] = useState(false); // slide-over on < xl screens
  const [debName, setDebName] = useState(persisted?.debName ?? "schema.sql");
  const [dbType, setDbType] = useState(persisted?.dbType ?? null); // selected engine from Create Deb modal
  const [visibility, setVisibility] = useState(persisted?.visibility ?? null); // null = default/existing deb, unspecified
  const [messages, setMessages] = useState([
    { from: "ai", text: "Ask me to explain, optimize, or generate schema changes — I can see your current file." },
  ]);
  const [input, setInput] = useState("");
  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const schema = useMemo(() => schemaFromSql(code), [code]);

  // "New Deb" dialog navigates here with the chosen name/description/visibility/engine.
  useEffect(() => {
    if (location.state?.newDeb) {
      const name = location.state.name || "untitled_deb";
      setDebName(`${name}.sql`);
      setDbType(location.state.dbType || "postgres");
      setVisibility(location.state.visibility || "private");
      setCode(blankDebTemplate(name, location.state.dbType));
      setMessages([{ from: "ai", text: `New Deb "${name}" created (${engineLabels[location.state.dbType] || "PostgreSQL"} · ${location.state.visibility || "private"}). Start writing your schema — I'll review it as you go.` }]);
      window.history.replaceState({}, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.at]);

  // Persist the active Deb any time its content or identity changes, so leaving the page
  // (or refreshing) doesn't lose it.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, debName, dbType, visibility }));
    } catch {
      /* ignore quota errors */
    }
  }, [code, debName, dbType, visibility]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    setMessages((m) => [...m, { from: "user", text: input }]);
    setInput("");
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        { from: "ai", text: "Analyzing schema… I'd suggest a composite index on (user_id, created_at) for the orders table to speed up this query pattern." },
      ]);
    }, 600);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCode(String(ev.target.result));
    reader.readAsText(file);
  };

  // Inviting a collaborator is a Team Space action — send the user there (with the invite
  // panel already open) instead of managing membership inline in the Workspace.
  const goInviteInTeam = () => {
    navigate("/team", { state: { openInvite: true, fromDeb: debName } });
  };

  const handleExport = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = debName;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Run Query: take me to the editor where the SQL lives.
  const runQuery = () => setViewMode("editor");

  return (
    <>
      <Topbar
        onMenuClick={openMobileSidebar}
        crumb={
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-ink-dim hidden sm:inline">production_cluster_v2</span>
            <span className="text-ink-dim/40 hidden sm:inline">/</span>
            <span className="truncate">{t.nav.workspace}</span>
            {dbType && (
              <span className="hidden sm:flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 text-signal-bright border-signal/40 bg-signal/10">
                <Server size={10} /> {engineLabels[dbType] || dbType}
              </span>
            )}
            {visibility && (
              <span className={`hidden sm:flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
                visibility === "public" ? "text-structure border-structure/40 bg-structure/10" : "text-ink-mid border-base-border"
              }`}>
                {visibility === "public" ? <Globe2 size={10} /> : <Lock size={10} />}
                {visibility}
              </span>
            )}
          </div>
        }
      />

      <div className="flex-1 flex min-h-0 relative">
        {/* file tree — collapsed to a slim icon rail by default so the editor gets the space */}
        <div
          className={`${treeOpen ? "w-48" : "w-12"} shrink-0 border-r border-base-border bg-base-surface hidden md:flex flex-col transition-all duration-150 overflow-hidden`}
        >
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
              title={debName}
              className={`flex items-center gap-2 rounded-md bg-nexdb-gradient-soft border border-signal/30 text-ink-hi ${treeOpen ? "px-2.5 py-2" : "justify-center py-2"}`}
            >
              <FileCode2 size={15} className="text-signal-bright shrink-0" />
              {treeOpen && <span className="truncate">{debName}</span>}
            </div>
            <div
              title="tables.json"
              className={`flex items-center gap-2 rounded-md text-ink-mid hover:bg-base-surface2 cursor-pointer ${treeOpen ? "px-2.5 py-2" : "justify-center py-2"}`}
            >
              <Braces size={15} className="shrink-0" />
              {treeOpen && <span className="truncate">tables.json</span>}
            </div>
          </div>

          <div className="mt-auto p-2 space-y-1.5">
            <input ref={fileInputRef} type="file" accept=".sql,.json,.txt" className="hidden" onChange={handleImport} />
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

        {/* editor + canvas */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="h-11 border-b border-base-border flex items-center justify-between px-3 sm:px-4 bg-base-surface shrink-0 gap-2">
            <span className="text-xs font-mono text-ink-mid truncate flex items-center gap-2">
              {debName}
              {dbType && (
                <span className="lg:hidden flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 text-signal-bright border-signal/40 bg-signal/10">
                  <Server size={10} /> {engineLabels[dbType] || dbType}
                </span>
              )}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={goInviteInTeam}
                className="flex items-center gap-1.5 text-xs text-ink-mid hover:text-ink-hi transition"
              >
                <UserPlus size={14} /> <span className="hidden sm:inline">Invite</span>
              </button>

              {/* Segmented view control: Editor / Split / Schema Canvas */}
              <div className="flex items-center gap-0.5 border border-base-border rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode("editor")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${
                    viewMode === "editor" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"
                  }`}
                  title={t.workspace.showSql}
                >
                  <FileCode2 size={13} /> <span className="hidden sm:inline">Editor</span>
                </button>
                <button
                  onClick={() => setViewMode("split")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${
                    viewMode === "split" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"
                  }`}
                  title="Editor + Schema Canvas"
                >
                  <Columns2 size={13} /> <span className="hidden sm:inline">Split</span>
                </button>
                <button
                  onClick={() => setViewMode("canvas")}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md transition ${
                    viewMode === "canvas" ? "bg-nexdb-gradient-soft text-ink-hi" : "text-ink-mid hover:text-ink-hi"
                  }`}
                  title={t.workspace.schemaCanvas}
                >
                  <PanelBottomOpen size={13} /> <span className="hidden sm:inline">Canvas</span>
                </button>
              </div>

              <button
                onClick={() => setAiOpen(true)}
                className="flex items-center gap-1.5 text-xs text-ink-mid hover:text-ink-hi transition xl:hidden"
              >
                <PanelRightOpen size={14} /> {t.workspace.aiReview}
              </button>
              <button
                onClick={runQuery}
                className="flex items-center gap-1.5 text-xs font-medium bg-nexdb-gradient text-[#050709] rounded-md px-3 py-1.5 hover:brightness-110 transition"
              >
                <Play size={13} /> <span className="hidden sm:inline">{t.workspace.runQuery}</span>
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
                options={{
                  fontSize: 13,
                  fontFamily: "JetBrains Mono, monospace",
                  minimap: { enabled: false },
                  padding: { top: 14 },
                  scrollBeyondLastLine: false,
                }}
              />
            </div>
          )}

          {viewMode !== "editor" && (
            <div className={viewMode === "split" ? "h-1/2 border-t border-base-border min-h-0" : "flex-1 min-h-0"}>
              <SchemaCanvas schema={schema} />
            </div>
          )}
        </div>

        {/* AI review + terminal — static column on xl+, slide-over drawer below that */}
        {aiOpen && (
          <div className="fixed inset-0 z-30 bg-black/50 xl:hidden" onClick={() => setAiOpen(false)} />
        )}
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
              <span className="text-[10px] font-mono text-ink-dim border border-base-border rounded-full px-2 py-0.5">BETA</span>
              <button onClick={() => setAiOpen(false)} className="text-ink-dim hover:text-ink-hi xl:hidden">
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scroll-thin p-3 space-y-3">
            {reviewItems.map((item, i) => {
              const tone = toneClasses[item.tone];
              const Icon = item.icon;
              return (
                <div key={i} className="border border-base-border rounded-lg p-3.5 bg-base-surface2">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className={`flex items-center gap-1.5 text-sm font-medium ${tone.text}`}>
                      <Icon size={14} /> {item.title}
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${tone.tag}`}>{item.tag}</span>
                  </div>
                  <p className="text-xs text-ink-dim leading-relaxed">{item.body}</p>
                  <div className="flex gap-2 mt-3">
                    {item.actions.map((a) => (
                      <button
                        key={a}
                        className={`text-xs px-2.5 py-1.5 rounded-md border transition ${
                          a === "apply" || a === "fixAll"
                            ? "bg-nexdb-gradient text-[#050709] border-transparent font-medium"
                            : "border-base-border text-ink-mid hover:text-ink-hi hover:border-signal/50"
                        }`}
                      >
                        {t.workspace[a]}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* AI terminal / chat-in-canvas */}
          <div className="border-t border-base-border shrink-0">
            <div className="flex items-center gap-2 px-4 py-2 text-xs text-ink-dim font-mono">
              <TerminalSquare size={13} /> nexdb-ai --terminal
            </div>
            <div className="max-h-40 overflow-y-auto scroll-thin px-4 space-y-2 pb-2">
              {messages.map((m, i) => (
                <p key={i} className={`text-xs font-mono leading-relaxed ${m.from === "ai" ? "text-structure" : "text-ink-hi"}`}>
                  <span className="text-ink-dim">{m.from === "ai" ? "ai>" : "you>"}</span> {m.text}
                </p>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="flex items-center gap-2 p-3 border-t border-base-border">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder={t.workspace.askAI}
                className="flex-1 bg-base-surface2 border border-base-border rounded-md px-3 py-2 text-xs font-mono outline-none focus:border-signal transition placeholder:text-ink-dim/60"
              />
              <button onClick={sendMessage} className="text-signal-bright hover:text-signal-bright/80">
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}