import { Search, Bell, Settings as SettingsIcon, Globe, Menu } from "lucide-react";
import { useLang } from "../i18n/LanguageContext";
import { useProfile } from "../context/ProfileContext";
import { Link } from "react-router-dom";

export default function Topbar({ crumb, onMenuClick }) {
  const { lang, toggleLang } = useLang();
  const { profile, initials } = useProfile();
  return (
    <header className="h-16 border-b border-base-border bg-base-bg/80 backdrop-blur flex items-center justify-between px-4 sm:px-6 shrink-0">
      <div className="flex items-center gap-3 text-sm text-ink-mid min-w-0">
        <button onClick={onMenuClick} className="lg:hidden text-ink-mid hover:text-ink-hi transition shrink-0">
          <Menu size={20} />
        </button>
        <span className="truncate">{crumb}</span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden md:flex items-center gap-2 bg-base-surface2 border border-base-border rounded-lg px-3 py-2 w-56 lg:w-72">
          <Search size={15} className="text-ink-dim shrink-0" />
          <input
            placeholder="Search objects…"
            className="bg-transparent outline-none text-sm text-ink-hi placeholder:text-ink-dim w-full"
          />
        </div>

        <button
          onClick={toggleLang}
          className="flex items-center gap-1.5 text-xs font-mono text-ink-mid border border-base-border rounded-lg px-2.5 py-2 hover:border-signal/50 hover:text-ink-hi transition"
          title="Toggle language"
        >
          <Globe size={14} />
          {lang.toUpperCase()}
        </button>

        <button className="relative text-ink-mid hover:text-ink-hi transition hidden sm:inline-flex">
          <Bell size={18} strokeWidth={1.8} />
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-danger" />
        </button>

        <Link to="/settings" className="text-ink-mid hover:text-ink-hi transition hidden sm:inline-flex">
          <SettingsIcon size={18} strokeWidth={1.8} />
        </Link>

        <Link
          to="/settings"
          title={profile.name}
          className="w-8 h-8 rounded-full bg-nexdb-metal flex items-center justify-center text-[11px] font-semibold text-[#050709] shrink-0 overflow-hidden"
        >
          {profile.avatar ? (
            <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
          ) : (
            initials
          )}
        </Link>
      </div>
    </header>
  );
}