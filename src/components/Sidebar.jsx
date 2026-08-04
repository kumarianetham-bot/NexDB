import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LayoutGrid, DatabaseZap, Users, Compass, Settings, Plus, ShieldCheck, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Logo from "./Logo";
import NewDebModal from "./NewDebModal";
import { useLang } from "../i18n/LanguageContext";

const items = [
  { to: "/dashboard", key: "dashboard", Icon: LayoutGrid },
  { to: "/workspace", key: "workspace", Icon: DatabaseZap },
  { to: "/team", key: "team", Icon: Users },
  { to: "/explore", key: "explore", Icon: Compass },
  { to: "/settings", key: "settings", Icon: Settings },
];

export default function Sidebar({ onNavigate, collapsed = false, onToggleCollapse }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [showNewDeb, setShowNewDeb] = useState(false);


  const handleCreate = (fields) => {
    navigate("/workspace", { state: { newDeb: true, ...fields, at: Date.now() } });
    setShowNewDeb(false);
    onNavigate?.();
  };

  return (
    <aside className={`${collapsed ? "w-20" : "w-60"} h-full bg-base-surface border-r border-base-border flex flex-col`}>
      <div className="h-16 flex items-center border-b border-base-border shrink-0 justify-between">
        <div className={`flex items-center ${collapsed ? "justify-center py-4" : "gap-2 px-2"}`}>
          <Logo size={26} withWordmark={!collapsed} />
        </div>
        <button onClick={onToggleCollapse} className="text-ink-dim hover:text-ink-hi px-3">
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>
      <div className="px-3 pt-4 pb-2 shrink-0">
        <p className="text-[10px] tracking-widest uppercase text-ink-dim font-mono">Project Navigator</p>
      </div>

      <nav className="flex-1 px-2 py-2 space-y-1 overflow-y-auto scroll-thin">
        {items.map(({ to, key, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 ${collapsed ? "justify-center py-3" : "px-3 py-2.5"} rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-nexdb-gradient-soft text-ink-hi border border-signal/30"
                  : "text-ink-mid hover:bg-base-surface2 hover:text-ink-hi border border-transparent"
              }`
            }
          >
            <Icon size={17} strokeWidth={1.8} />
            {!collapsed && t.nav[key]}
          </NavLink>
        ))}
      </nav>

      <div className={`px-3 pb-3 shrink-0 ${collapsed ? "px-2" : ""}`}>
        {collapsed ? (
          <button
            onClick={() => setShowNewDeb(true)}
            title="Create new Deb"
            className="w-11 h-11 mx-auto flex items-center justify-center rounded-lg bg-nexdb-gradient text-[#050709] shadow-glow-signal hover:brightness-110 transition"
          >
            <Plus size={18} strokeWidth={2.4} />
          </button>
        ) : (
          <button
            onClick={() => setShowNewDeb(true)}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium text-sm py-2.5 shadow-glow-signal hover:brightness-110 transition"
          >
            <Plus size={16} /> {t.nav.newDeb}
          </button>
        )}
      </div>

      <div className={`px-4 py-3 border-t border-base-border text-xs text-structure shrink-0 ${collapsed ? 'flex-col items-center' : 'flex items-center gap-2'}`}>
        <ShieldCheck size={14} />
        <span className={`${collapsed ? 'text-[10px] mt-1' : ''}`}>Connected · Healthy</span>
      </div>

      <NewDebModal open={showNewDeb} onClose={() => setShowNewDeb(false)} onCreate={handleCreate} />
    </aside>
  );
}