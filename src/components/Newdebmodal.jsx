import { useState } from "react";
import { X, DatabaseZap, Lock, Globe2, Server, ChevronDown } from "lucide-react";

const engines = [
  { id: "postgres", name: "PostgreSQL" },
  { id: "mysql", name: "MySQL" },
  { id: "sqlite", name: "SQLite" },
  { id: "sqlserver", name: "SQL Server" },
  { id: "mariadb", name: "MariaDB" },
  { id: "oracle", name: "Oracle" },
];

export default function NewDebModal({ open, onClose, onCreate }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [engine, setEngine] = useState("postgres");

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const finalName = name.trim() || "untitled_deb";
    onCreate({ name: finalName, description: description.trim(), visibility, dbType: engine });
    setName("");
    setDescription("");
    setVisibility("private");
    setEngine("postgres");
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <form onSubmit={submit} className="relative z-10 w-full max-w-md bg-base-surface border border-signal/30 rounded-xl2 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-sm flex items-center gap-2">
            <DatabaseZap size={15} className="text-signal-bright" /> Create a new Deb
          </h3>
          <button type="button" onClick={onClose} className="text-ink-dim hover:text-ink-hi">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Deb name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. inventory_service_schema"
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm font-mono outline-none focus:border-signal transition placeholder:text-ink-dim/60"
            />
          </div>

          <div>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Database type</label>
            <div className="relative mt-1.5">
              <Server size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-dim pointer-events-none" />
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                className="w-full appearance-none bg-base-surface2 border border-base-border rounded-lg pl-9 pr-9 py-2.5 text-sm outline-none focus:border-signal transition text-ink-hi cursor-pointer"
              >
                {engines.map((e) => (
                  <option key={e.id} value={e.id} className="bg-base-surface2 text-ink-hi">
                    {e.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim pointer-events-none" />
            </div>
            <p className="text-[11px] text-ink-dim mt-1.5">
              The starter template and AI review will target {engines.find((e) => e.id === engine)?.name}.
            </p>
          </div>

          <div>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this schema for?"
              rows={2}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal transition resize-none placeholder:text-ink-dim/60"
            />
          </div>

          <div>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Visibility</label>
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setVisibility("private")}
                className={`flex items-center justify-center gap-2 text-sm rounded-lg py-2.5 border transition ${
                  visibility === "private" ? "bg-nexdb-gradient-soft border-signal/50 text-ink-hi" : "border-base-border text-ink-mid hover:text-ink-hi"
                }`}
              >
                <Lock size={14} /> Private
              </button>
              <button
                type="button"
                onClick={() => setVisibility("public")}
                className={`flex items-center justify-center gap-2 text-sm rounded-lg py-2.5 border transition ${
                  visibility === "public" ? "bg-nexdb-gradient-soft border-structure/50 text-ink-hi" : "border-base-border text-ink-mid hover:text-ink-hi"
                }`}
              >
                <Globe2 size={14} /> Public
              </button>
            </div>
            <p className="text-[11px] text-ink-dim mt-1.5">
              {visibility === "private"
                ? "Only invited collaborators can see this Deb."
                : "Anyone can discover and fork this Deb from Explore Public Debs."}
            </p>
          </div>
        </div>

        <button
          type="submit"
          className="w-full mt-6 flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium py-2.5 shadow-glow-signal hover:brightness-110 transition"
        >
          Create Deb
        </button>
      </form>
    </div>
  );
}

