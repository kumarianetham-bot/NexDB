import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LayoutGrid, DatabaseZap, Users, Compass, Settings, Plus, ShieldCheck } from "lucide-react";
import Logo from "./Logo";
import NewDebModal from "./NewDebModal";
import { useLang } from "../i18n/LanguageContext";
import { createDeb } from "../api/debs";

const items = [
  { to: "/dashboard", key: "dashboard", Icon: LayoutGrid },
  { to: "/workspace", key: "workspace", Icon: DatabaseZap },
  { to: "/team", key: "team", Icon: Users },
  { to: "/explore", key: "explore", Icon: Compass },
  { to: "/settings", key: "settings", Icon: Settings },
];

export default function Sidebar({ onNavigate }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [showNewDeb, setShowNewDeb] = useState(false);

  // "New Query" opens a real "Create new Deb" dialog and creates it on the actual backend —
  // navigation now uses the server-assigned debid, not a locally-invented id.
  const handleCreate = async ({ name, description, visibility }) => {
    const deb = await createDeb({ title: name, description, visibility });
    navigate(`/workspace/${deb.debid}`);
    setShowNewDeb(false);
    onNavigate?.();
  };

  return (
    <aside className="w-60 h-full bg-base-surface border-r border-base-border flex flex-col">
      <div className="h-16 flex items-center px-5 border-b border-base-border shrink-0">
        <Logo size={26} />
      </div>

      <div className="px-4 pt-4 pb-2 shrink-0">
        <p className="text-[10px] tracking-widest uppercase text-ink-dim font-mono">Project Navigator</p>
        <p className="text-xs text-ink-mid mt-0.5">Production Cluster</p>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto scroll-thin">
        {items.map(({ to, key, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-nexdb-gradient-soft text-ink-hi border border-signal/30"
                  : "text-ink-mid hover:bg-base-surface2 hover:text-ink-hi border border-transparent"
              }`
            }
          >
            <Icon size={17} strokeWidth={1.8} />
            {t.nav[key]}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 pb-3 shrink-0">
        <button
          onClick={() => setShowNewDeb(true)}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium text-sm py-2.5 shadow-glow-signal hover:brightness-110 transition"
        >
          <Plus size={16} /> New Query
        </button>
      </div>

      <div className="px-4 py-3 border-t border-base-border flex items-center gap-2 text-xs text-structure shrink-0">
        <ShieldCheck size={14} />
        <span>Connected · Healthy</span>
      </div>

      <NewDebModal open={showNewDeb} onClose={() => setShowNewDeb(false)} onCreate={handleCreate} />
    </aside>
  );
}