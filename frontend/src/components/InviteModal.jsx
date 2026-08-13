import { useState } from "react";
import { X, UserPlus, Mail } from "lucide-react";
import { useCollaborators } from "../context/CollaboratorsContext";

export default function InviteModal({ open, onClose }) {
  const { teammates, inviteCollaborator, removeTeammate, isLoading, error } = useCollaborators();
  // The API accepts either an email or a username in the same field (CollaboratorInvite.identifier).
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState("editor");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setIsSubmitting(true);
    try {
      await inviteCollaborator(identifier, role);
      setIdentifier("");
    } catch {
      // failure is already captured in `error` from the context and rendered below
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (userId) => {
    setRemovingId(userId);
    try {
      await removeTeammate(userId);
    } catch {
      // failure is already captured in `error` from the context and rendered below
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-base-surface border border-signal/30 rounded-xl2 p-5 max-h-[85vh] overflow-y-auto scroll-thin">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-sm flex items-center gap-2">
            <UserPlus size={15} className="text-signal-bright" /> Invite a collaborator
          </h3>
          <button onClick={onClose} className="text-ink-dim hover:text-ink-hi">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex items-center gap-2 bg-base-surface2 border border-base-border rounded-lg px-3 py-2">
            <Mail size={14} className="text-ink-dim shrink-0" />
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Email or username"
              className="bg-transparent outline-none text-sm w-full placeholder:text-ink-dim"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="bg-base-surface2 border border-base-border rounded-lg px-3 py-2 text-sm outline-none focus:border-signal"
          >
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center gap-1.5 text-sm font-medium bg-nexdb-gradient text-[#050709] rounded-lg px-4 py-2 hover:brightness-110 transition shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <UserPlus size={14} /> {isSubmitting ? "Inviting…" : "Invite"}
          </button>
        </form>

        {error && <p className="text-xs text-danger mt-2">{error}</p>}

        <div className="mt-5 space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-ink-dim">
            Current members · {teammates.length}
          </p>
          {isLoading && teammates.length === 0 && (
            <p className="text-xs text-ink-dim">Loading collaborators…</p>
          )}
          {!isLoading && teammates.length === 0 && (
            <p className="text-xs text-ink-dim">No collaborators yet — invite someone above.</p>
          )}
          {teammates.map((m) => (
            <div key={m.user_id} className="flex items-center gap-3 group">
              <div className="w-7 h-7 rounded-full bg-nexdb-metal shrink-0 flex items-center justify-center text-[10px] font-semibold text-[#050709]">
                {(m.full_name || m.username || "?").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm truncate">{m.full_name || m.username}</p>
                <p className="text-[11px] text-ink-dim truncate">@{m.username}</p>
              </div>
              <span className="text-[10px] font-mono text-ink-dim border border-base-border rounded-full px-2 py-0.5 shrink-0 capitalize">
                {m.role}
              </span>
              <button
                onClick={() => handleRemove(m.user_id)}
                disabled={removingId === m.user_id}
                className="text-ink-dim hover:text-danger opacity-0 group-hover:opacity-100 transition shrink-0 disabled:opacity-40"
                title="Remove collaborator"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}