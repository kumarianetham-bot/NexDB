import { useState, useEffect, useRef } from "react";
import { useLocation, useOutletContext, useParams } from "react-router-dom";
import { Send, Activity, Paperclip, AtSign, Smile, UserPlus, Users, ShieldCheck, X } from "lucide-react";
import Topbar from "../components/Topbar";
import InviteModal from "../components/InviteModal";
import { useCollaborators } from "../context/CollaboratorsContext";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../i18n/LanguageContext";
import { getMyDebs } from "../api/debs";
import { getDebMessages, postDebMessage } from "../api/collaboration";

const schemaChanges = [
  { time: "12:45 PM", who: "Alex Rivera", body: <>Updated <span className="font-mono text-signal-bright">user_events</span> to include <span className="font-mono text-structure">geo_location</span> shard key.</> },
  { time: "11:20 AM", who: "Marcus Thorne", body: <>Added composite index on <span className="font-mono text-signal-bright">orders(user_id, created_at)</span>.</> },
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

const initials = (name) =>
  (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");

const formatInvitedAt = (iso) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
};

const formatMsgTime = (iso) => {
  try {
    return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
};

export default function TeamSpace() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const location = useLocation();
  const { account } = useAuth();

  const { id: debIdParam } = useParams();

  const { teammates, activeDebId, setActiveDeb, isLoading, error } = useCollaborators();

  // Real chat, scoped to activeDebId — replaces the old hardcoded chatSeed.
  const [chat, setChat] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitedFrom, setInvitedFrom] = useState(null);
  const [resolveError, setResolveError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function resolveDeb() {
      if (debIdParam) {
        setActiveDeb(debIdParam);
        return;
      }
      try {
        const debs = await getMyDebs();
        if (cancelled) return;
        if (debs.length === 0) {
          setResolveError("You don't have any Debs yet — create one to manage its team.");
          return;
        }
        const mostRecent = [...debs].sort(
          (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
        )[0];
        setActiveDeb(mostRecent.debid);
      } catch (err) {
        if (!cancelled) setResolveError(err.message);
      }
    }

    resolveDeb();
    return () => {
      cancelled = true;
    };
  }, [debIdParam]);

  useEffect(() => {
    if (location.state?.openInvite) {
      setInviteOpen(true);
      setInvitedFrom(location.state.fromDeb || null);
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  // Load real messages whenever the active Deb changes.
  useEffect(() => {
    if (!activeDebId) {
      setChat([]);
      return;
    }
    let cancelled = false;
    setChatLoading(true);
    setChatError("");
    (async () => {
      try {
        const data = await getDebMessages(activeDebId);
        if (!cancelled) setChat(data);
      } catch (err) {
        if (!cancelled) setChatError(err.message || "Couldn't load messages.");
      } finally {
        if (!cancelled) setChatLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [activeDebId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  // Resolves a message's user_id to a real display name: "You" for the current user,
  // otherwise looked up in the active Deb's real collaborator list. Falls back to a
  // generic label if the sender isn't in that list (e.g. the Deb's owner, who may not
  // appear in /collaborators themselves — a real gap worth flagging to the backend team
  // if it turns out owners never show up as a "member" of their own Deb).
  const displayName = (userId) => {
    if (account && String(account.userid) === String(userId)) return "You";
    const match = teammates.find((m) => String(m.user_id) === String(userId));
    return match ? (match.full_name || match.username) : `User #${userId}`;
  };

  const adminCount = teammates.filter((m) => m.role === "admin").length;

  const send = async () => {
    const text = msg.trim();
    if (!text || !activeDebId || sending || !account) return;
    setSending(true);
    setMsg("");
    try {
      const saved = await postDebMessage(activeDebId, String(account.userid), text);
      setChat((c) => [...c, saved]);
    } catch (err) {
      setChatError(err.message || "Couldn't send that message.");
      setMsg(text); // give it back so nothing typed is lost
    } finally {
      setSending(false);
    }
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
              <p className="text-ink-dim text-sm mt-1">{t.team.subtitle}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setInviteOpen(true)}
                disabled={!activeDebId}
                className="flex items-center gap-1.5 text-sm border border-base-border rounded-lg px-3 py-2 text-ink-mid hover:text-ink-hi hover:border-signal/50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UserPlus size={14} /> {t.team.manageAccess}
              </button>
              <button className="text-sm bg-nexdb-gradient text-[#050709] font-medium rounded-lg px-3 py-2 shadow-glow-signal hover:brightness-110 transition">
                {t.team.deploy}
              </button>
            </div>
          </div>

          {resolveError && (
            <div className="bg-base-surface border border-danger/30 rounded-xl2 p-4 text-sm text-danger">
              {resolveError}
            </div>
          )}
          {error && !resolveError && (
            <div className="bg-base-surface border border-danger/30 rounded-xl2 p-4 text-sm text-danger">
              {error}
            </div>
          )}

          {/* quick-glance stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <StatCard Icon={Users} label="Members" value={teammates.length} />
            <StatCard Icon={ShieldCheck} label="Admins" value={adminCount} tone="text-structure" />
            <StatCard Icon={Activity} label="Uptime" value="99.8%" tone="text-structure" />
          </div>

          {/* Team Members — real collaborators for the active Deb */}
          <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm">{t.team.members}</h3>
              <button
                onClick={() => setInviteOpen(true)}
                disabled={!activeDebId}
                className="text-ink-dim hover:text-signal-bright transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Add collaborator"
              >
                <UserPlus size={15} />
              </button>
            </div>

            {isLoading && teammates.length === 0 && (
              <p className="text-sm text-ink-dim">Loading collaborators…</p>
            )}
            {!isLoading && teammates.length === 0 && !resolveError && (
              <p className="text-sm text-ink-dim">No collaborators yet — invite someone to get started.</p>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              {teammates.map((m) => (
                <div key={m.user_id} className="flex items-center gap-3 bg-base-surface2 border border-base-border rounded-xl p-3.5 hover:border-signal/40 transition">
                  <div className="w-10 h-10 rounded-full bg-nexdb-metal flex items-center justify-center text-[#050709] text-xs font-semibold shrink-0">
                    {initials(m.full_name || m.username)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{m.full_name || m.username}</p>
                    <p className="text-[11px] text-ink-dim truncate">
                      @{m.username} · joined {formatInvitedAt(m.invited_at)}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-ink-mid border border-base-border rounded-full px-2 py-0.5 shrink-0 capitalize">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Team Activity + Schema Changes side by side */}
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="bg-base-surface border border-base-border rounded-xl2 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-sm">{t.team.teamActivity}</h3>
                <button
                  onClick={() => setInviteOpen(true)}
                  disabled={!activeDebId}
                  className="text-ink-dim hover:text-signal-bright transition disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Add collaborator"
                >
                  <UserPlus size={15} />
                </button>
              </div>
              <div className="space-y-2.5 flex-1">
                {teammates.map((m) => (
                  <div key={m.user_id} className="flex items-center gap-3 bg-base-surface2 rounded-lg px-3 py-2">
                    <div className="w-7 h-7 rounded-full bg-nexdb-metal shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">{m.full_name || m.username}</p>
                      <p className="text-[11px] text-ink-dim truncate">joined {formatInvitedAt(m.invited_at)}</p>
                    </div>
                    <span className="text-[10px] font-mono text-ink-dim border border-base-border rounded-full px-2 py-0.5 shrink-0 capitalize">
                      {m.role}
                    </span>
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

        {/* right column: Cluster Chat gets the whole side, full height — now real */}
        <div className="col-span-12 xl:col-span-4 flex flex-col min-h-[420px] xl:min-h-0">
          <div className="flex-1 bg-base-surface border border-base-border rounded-xl2 flex flex-col min-h-0">
            <div className="px-4 py-3 border-b border-base-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{t.team.chat}</span>
                <span className="w-2 h-2 rounded-full bg-structure pulse-dot" />
              </div>
              <div className="flex -space-x-2">
                {teammates.slice(0, 4).map((m) => (
                  <div key={m.user_id} title={m.full_name || m.username} className="w-6 h-6 rounded-full bg-nexdb-metal border-2 border-base-surface" />
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-3">
              {chatLoading && <p className="text-xs text-ink-dim">Loading messages…</p>}
              {chatError && (
                <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2">{chatError}</p>
              )}
              {!chatLoading && !activeDebId && (
                <p className="text-xs text-ink-dim">Select or create a Deb to start a conversation.</p>
              )}
              {!chatLoading && activeDebId && chat.length === 0 && !chatError && (
                <p className="text-xs text-ink-dim">No messages yet — say something below.</p>
              )}
              {chat.map((c) => {
                const mine = account && String(account.userid) === String(c.user_id);
                return (
                  <div key={c.id} className={mine ? "text-right" : ""}>
                    <p className="text-[11px] text-ink-dim mb-1">{displayName(c.user_id)} · {formatMsgTime(c.created_at)}</p>
                    <div className={`inline-block max-w-[85%] text-sm rounded-lg px-3 py-2 ${mine ? "bg-nexdb-gradient text-[#050709]" : "bg-base-surface2 text-ink-hi"}`}>
                      {c.content}
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
            <div className="flex items-center gap-2 p-3 border-t border-base-border shrink-0">
              <Paperclip size={15} className="text-ink-dim hidden sm:block" />
              <AtSign size={15} className="text-ink-dim hidden sm:block" />
              <Smile size={15} className="text-ink-dim hidden sm:block" />
              <input
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder={activeDebId ? "Type a message…" : "Select a Deb first…"}
                disabled={!activeDebId || sending}
                className="flex-1 bg-base-surface2 border border-base-border rounded-md px-3 py-2 text-sm outline-none focus:border-signal transition disabled:opacity-60"
              />
              <button onClick={send} disabled={!activeDebId || sending} className="text-signal-bright disabled:opacity-50">
                <Send size={16} />
              </button>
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