import { useState, useEffect } from "react";
import { useLocation, useOutletContext } from "react-router-dom";
import { Send, Activity, Paperclip, AtSign, Smile, UserPlus, Users, Clock, X, Wifi, WifiOff } from "lucide-react";
import Topbar from "../components/Topbar";
import InviteModal from "../components/InviteModal";
import { useCollaborators } from "../context/CollaboratorsContext";
import { useLang } from "../i18n/LanguageContext";

const schemaChanges = [
  { time: "12:45 PM", who: "Alex Rivera", body: <>Updated <span className="font-mono text-signal-bright">user_events</span> to include <span className="font-mono text-structure">geo_location</span> shard key.</> },
  { time: "11:20 AM", who: "Marcus Thorne", body: <>Added composite index on <span className="font-mono text-signal-bright">orders(user_id, created_at)</span>.</> },
];

const chatSeed = [
  { who: "Sarah Chen", time: "10:04", text: "Anyone looked at the spikes on the staging db lately?", me: false },
  { who: "You", time: "10:06", text: "I'm seeing it too. Running a trace now on the query analyzer.", me: true },
  { who: "Marcus", time: "10:07", text: "Might be the new batch worker. I'll pause it.", me: false },
  { who: "Alex Rivera", time: "10:09", text: "Pausing Log_Ingestion_Pipe now — will report back once it's off.", me: false },
];

function StatCard({ Icon, label, value, tone = "text-ink-hi" }) {
  return (
    <div className="flex items-center gap-3 bg-base-surface border border-base-border rounded-xl2 px-4 py-3">
      <div className="w-8 h-8 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright shrink-0">
        <Icon size={15} />
      </div>
      <div className="min-w-0">
        <p className={`font-display font-semibold text-lg leading-tight ${tone}`}>{value}</p>
        <p className="text-[11px] text-ink-dim truncate">{label}</p>
      </div>
    </div>
  );
}

// Avatar initials from a member's name (e.g. "Alex Rivera" -> "AR")
const initials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");

export default function TeamSpace() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const location = useLocation();
  const { teammates, pending } = useCollaborators();

  const [chat, setChat] = useState(chatSeed);
  const [msg, setMsg] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitedFrom, setInvitedFrom] = useState(null);

  // Coming here from the Workspace's "Invite" button — open the invite panel automatically.
  useEffect(() => {
    if (location.state?.openInvite) {
      setInviteOpen(true);
      setInvitedFrom(location.state.fromDeb || null);
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  const onlineCount = teammates.filter((m) => m.online).length;

  const send = () => {
    if (!msg.trim()) return;
    setChat((c) => [...c, { who: "You", time: "now", text: msg, me: true }]);
    setMsg("");
  };

  return (
    <>
      <Topbar onMenuClick={openMobileSidebar} crumb={<span>{t.nav.team}</span>} />

      <main className="flex-1 min-h-0 grid grid-cols-12 gap-5 p-4 sm:p-6 overflow-y-auto scroll-thin xl:overflow-hidden">
        {/* left column: everything about the team & its work */}
        <div className="col-span-12 xl:col-span-8 flex flex-col min-h-0 gap-5 xl:overflow-y-auto xl:scroll-thin xl:pr-1">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="font-display text-2xl font-semibold">{t.team.title}</h1>
              <p className="text-ink-dim text-sm mt-1">
                {t.team.subtitle} <span className="text-signal-bright font-mono">nexdb_production_cluster</span>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setInviteOpen(true)}
                className="flex items-center gap-1.5 text-sm border border-base-border rounded-lg px-3 py-2 text-ink-mid hover:text-ink-hi hover:border-signal/50 transition"
              >
                <UserPlus size={14} /> {t.team.manageAccess}
              </button>
              <button className="text-sm bg-nexdb-gradient text-[#050709] font-medium rounded-lg px-3 py-2 shadow-glow-signal hover:brightness-110 transition">
                {t.team.deploy}
              </button>
            </div>
          </div>

          {/* quick-glance stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard Icon={Users} label="Members" value={teammates.length} />
            <StatCard Icon={Activity} label="Active now" value={onlineCount} tone="text-structure" />
            <StatCard Icon={Clock} label="Pending invites" value={pending.length} tone="text-amber" />
            <StatCard Icon={Activity} label="Uptime" value="99.8%" tone="text-structure" />
          </div>

          {/* Team Members — replaced the old Active Projects table */}
          <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm">{t.team.members}</h3>
              <button onClick={() => setInviteOpen(true)} className="text-ink-dim hover:text-signal-bright transition" title="Add collaborator">
                <UserPlus size={15} />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {teammates.map((m) => (
                <div key={m.name} className="flex items-center gap-3 bg-base-surface2 border border-base-border rounded-xl p-3.5 hover:border-signal/40 transition">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-nexdb-metal flex items-center justify-center text-[#050709] text-xs font-semibold">
                      {initials(m.name)}
                    </div>
                    <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-base-surface2 flex items-center justify-center ${
                      m.online ? "bg-structure" : "bg-ink-dim"
                    }`}>
                      {m.online ? <Wifi size={7} className="text-[#050709]" /> : <WifiOff size={7} className="text-white" />}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{m.name}</p>
                    <p className="text-[11px] text-ink-dim truncate">{m.status}</p>
                  </div>
                  <span className="text-[10px] font-mono text-ink-mid border border-base-border rounded-full px-2 py-0.5 shrink-0">{m.role}</span>
                </div>
              ))}
            </div>
            {pending.length > 0 && (
              <p className="text-[11px] text-ink-dim mt-3">
                {pending.length} pending invite{pending.length > 1 ? "s" : ""} — visible in the invite dialog.
              </p>
            )}
          </div>

          {/* Team Activity + Schema Changes side by side */}
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="bg-base-surface border border-base-border rounded-xl2 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-sm">{t.team.teamActivity}</h3>
                <button onClick={() => setInviteOpen(true)} className="text-ink-dim hover:text-signal-bright transition" title="Add collaborator">
                  <UserPlus size={15} />
                </button>
              </div>
              <div className="space-y-2.5 flex-1">
                {teammates.map((m) => (
                  <div key={m.name} className="flex items-center gap-3 bg-base-surface2 rounded-lg px-3 py-2">
                    <div className="relative shrink-0">
                      <div className="w-7 h-7 rounded-full bg-nexdb-metal" />
                      <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-base-surface2 ${m.online ? "bg-structure" : "bg-ink-dim"}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">{m.name}</p>
                      <p className="text-[11px] text-ink-dim truncate">{m.status}</p>
                    </div>
                    <span className="text-[10px] font-mono text-ink-dim border border-base-border rounded-full px-2 py-0.5 shrink-0">{m.role}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
              <h3 className="font-medium text-sm mb-3">{t.team.schemaChanges}</h3>
              <div className="space-y-4">
                {schemaChanges.map((c, i) => (
                  <div key={i} className="border-l-2 border-signal/40 pl-3">
                    <p className="text-[11px] text-ink-dim font-mono">{c.time} — {c.who}</p>
                    <p className="text-sm mt-0.5 leading-relaxed">{c.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* right column: Cluster Chat gets the whole side, full height */}
        <div className="col-span-12 xl:col-span-4 flex flex-col min-h-[420px] xl:min-h-0">
          <div className="flex-1 bg-base-surface border border-base-border rounded-xl2 flex flex-col min-h-0">
            <div className="px-4 py-3 border-b border-base-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{t.team.chat}</span>
                <span className="w-2 h-2 rounded-full bg-structure pulse-dot" />
              </div>
              <div className="flex -space-x-2">
                {teammates.slice(0, 4).map((m) => (
                  <div key={m.name} title={m.name} className="w-6 h-6 rounded-full bg-nexdb-metal border-2 border-base-surface" />
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-3">
              {chat.map((c, i) => (
                <div key={i} className={c.me ? "text-right" : ""}>
                  <p className="text-[11px] text-ink-dim mb-1">{c.who} · {c.time}</p>
                  <div className={`inline-block max-w-[85%] text-sm rounded-lg px-3 py-2 ${c.me ? "bg-nexdb-gradient text-[#050709]" : "bg-base-surface2 text-ink-hi"}`}>
                    {c.text}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 p-3 border-t border-base-border shrink-0">
              <Paperclip size={15} className="text-ink-dim hidden sm:block" />
              <AtSign size={15} className="text-ink-dim hidden sm:block" />
              <Smile size={15} className="text-ink-dim hidden sm:block" />
              <input
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Type a message…"
                className="flex-1 bg-base-surface2 border border-base-border rounded-md px-3 py-2 text-sm outline-none focus:border-signal transition"
              />
              <button onClick={send} className="text-signal-bright"><Send size={16} /></button>
            </div>
          </div>
        </div>
      </main>

      {invitedFrom && inviteOpen && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] bg-base-surface border border-signal/40 rounded-lg px-4 py-2 text-xs text-ink-mid shadow-glow-signal flex items-center gap-2">
          Inviting a collaborator for <span className="font-mono text-signal-bright">{invitedFrom}</span>
          <button onClick={() => setInvitedFrom(null)} className="text-ink-dim hover:text-ink-hi"><X size={13} /></button>
        </div>
      )}
      <InviteModal open={inviteOpen} onClose={() => { setInviteOpen(false); setInvitedFrom(null); }} />
    </>
  );
}

