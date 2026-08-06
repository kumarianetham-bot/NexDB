import { useState } from "react";
import { X, UserPlus, Mail } from "lucide-react";
import { useCollaborators } from "../context/CollaboratorsContext";


export default function InviteModal({ open, onClose }) {
  const { teammates, pending, inviteCollaborator, revokeInvite, removeTeammate } = useCollaborators();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Editor");

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    inviteCollaborator(email, role);
    setEmail("");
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
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="bg-transparent outline-none text-sm w-full placeholder:text-ink-dim"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="bg-base-surface2 border border-base-border rounded-lg px-3 py-2 text-sm outline-none focus:border-signal"
          >
            <option>Admin</option>
            <option>Editor</option>
            <option>Viewer</option>
          </select>
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 text-sm font-medium bg-nexdb-gradient text-[#050709] rounded-lg px-4 py-2 hover:brightness-110 transition shrink-0"
          >
            <UserPlus size={14} /> Invite
          </button>
        </form>

        {pending.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-[11px] uppercase tracking-widest text-ink-dim">Pending invites</p>
            {pending.map((p) => (
              <div key={p.email} className="flex items-center justify-between text-sm bg-base-surface2 border border-base-border rounded-lg px-3 py-2">
                <span className="font-mono text-ink-mid truncate">{p.email}</span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[10px] font-mono text-amber border border-amber/40 bg-amber/10 rounded-full px-2 py-0.5">
                    {p.role} · pending
                  </span>
                  <button onClick={() => revokeInvite(p.email)} className="text-ink-dim hover:text-danger">
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-ink-dim">Current members · {teammates.length}</p>
          {teammates.map((m) => (
            <div key={m.name} className="flex items-center gap-3 group">
              <div className="w-7 h-7 rounded-full bg-nexdb-metal shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm truncate">{m.name}</p>
                <p className="text-[11px] text-ink-dim truncate">{m.email}</p>
              </div>
              <span className="text-[10px] font-mono text-ink-dim border border-base-border rounded-full px-2 py-0.5 shrink-0">{m.role}</span>
              <button
                onClick={() => removeTeammate(m.name)}
                className="text-ink-dim hover:text-danger opacity-0 group-hover:opacity-100 transition shrink-0"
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