import { useState } from "react";
import { X, DatabaseZap, Lock, Globe2 } from "lucide-react";

// Answers "where do they put the deb name / make it public or private" — clicking
// "New Query" now opens this instead of silently jumping into a blank editor.
export default function NewDebModal({ open, onClose, onCreate }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    const finalName = name.trim() || "untitled_deb";
    setError("");
    setLoading(true);
    try {
      // onCreate now does the real POST /debs call and navigates on success — awaited here
      // so we can show a spinner and surface any server error (validation, rate limit, etc.)
      // without closing the dialog on failure.
      await onCreate({ name: finalName, description: description.trim(), visibility });
      setName("");
      setDescription("");
      setVisibility("private");
    } catch (err) {
      setError(err?.message || "Couldn't create the Deb — please try again.");
    } finally {
      setLoading(false);
    }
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

        {error && (
          <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2 mt-4">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-6 flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium py-2.5 shadow-glow-signal hover:brightness-110 transition disabled:opacity-80"
        >
          {loading ? (
            <span className="w-4 h-4 rounded-full border-2 border-[#050709]/30 border-t-[#050709] animate-spin" />
          ) : (
            "Create Deb"
          )}
        </button>
      </form>
    </div>
  );
}