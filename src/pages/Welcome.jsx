import { Link } from "react-router-dom";
import {
  ArrowRight, PlayCircle, Sparkles, Users2, GitBranch, LayoutDashboard,
  Bell, Settings as SettingsIcon, Globe,
} from "lucide-react";
import Logo from "../components/Logo";
import { useLang } from "../i18n/LanguageContext";

const features = [
  { Icon: Sparkles, title: "AI-Powered Reviews", body: "Automated quality checks for schemas and complex SQL. Indexing, normalization, and performance risk — caught instantly." },
  { Icon: Users2, title: "Real-time Collaboration", body: "Work together in a unified workspace. Live cursors and synchronized schema modeling keep every engineer on the same page." },
  { Icon: GitBranch, title: "Versioned Debs", body: "Track every migration with Deb versioning. Branch schema changes and merge them with visual diff tools." },
  { Icon: LayoutDashboard, title: "Team Dashboards", body: "Deeper insight into project health, team velocity, and architecture trends across your whole stack." },
];

export default function Welcome() {
  const { t, lang, toggleLang } = useLang();
  return (
    <div className="min-h-screen bg-base-bg text-ink-hi">
      {/* nav */}
      <header className="flex items-center justify-between px-8 h-16 border-b border-base-border">
        <Logo size={26} />
        <nav className="hidden md:flex items-center gap-7 text-sm text-ink-mid">
          <Link to="/dashboard" className="hover:text-ink-hi transition">{t.nav.workspace}</Link>
          <Link to="/team" className="hover:text-ink-hi transition">{t.nav.team}</Link>
          <Link to="/explore" className="hover:text-ink-hi transition">{t.nav.explore}</Link>
          <span className="hover:text-ink-hi transition cursor-pointer">{t.nav.docs}</span>
        </nav>
        <div className="flex items-center gap-3">
          <button onClick={toggleLang} className="flex items-center gap-1.5 text-xs font-mono text-ink-mid border border-base-border rounded-lg px-2.5 py-2 hover:border-signal/50 hover:text-ink-hi transition">
            <Globe size={14} /> {lang.toUpperCase()}
          </button>
          <Bell size={17} className="text-ink-mid hidden sm:block" />
          <SettingsIcon size={17} className="text-ink-mid hidden sm:block" />
          <Link to="/login" className="text-sm text-ink-mid hover:text-ink-hi transition">Sign in</Link>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden nexdb-grid-bg">
        <div className="absolute inset-0 bg-gradient-to-b from-signal/10 via-transparent to-base-bg pointer-events-none" />
        <div className="relative z-10 max-w-4xl mx-auto text-center px-6 pt-24 pb-16">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-structure border border-structure/30 bg-structure/10 rounded-full px-3 py-1 mb-6">
            <Sparkles size={12} /> v2.4.0 Engine Update Live
          </span>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold leading-tight">
            Build better databases
            <br />
            <span className="bg-clip-text text-transparent bg-nexdb-metal">together.</span>
          </h1>
          <p className="text-ink-dim mt-6 max-w-xl mx-auto leading-relaxed">
            The collaborative home for database design, with AI review built in. Write SQL, watch
            your schema draw itself, and ship migrations your whole team trusts.
          </p>
          <div className="flex items-center justify-center gap-3 mt-8">
            <Link to="/signup" className="flex items-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium px-5 py-3 shadow-glow-signal hover:brightness-110 transition">
              Get started free <ArrowRight size={16} />
            </Link>
            <button className="flex items-center gap-2 rounded-lg border border-base-border px-5 py-3 text-sm hover:border-signal/50 hover:bg-base-surface2 transition">
              <PlayCircle size={16} /> Watch demo
            </button>
          </div>
        </div>

        {/* product preview strip */}
        <div className="relative z-10 max-w-5xl mx-auto px-6 pb-24">
          <div className="rounded-xl2 border border-base-border bg-base-surface overflow-hidden shadow-2xl">
            <div className="h-9 flex items-center gap-1.5 px-4 border-b border-base-border bg-base-surface2">
              <span className="w-2.5 h-2.5 rounded-full bg-danger/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-structure/70" />
              <span className="ml-3 text-[11px] font-mono text-ink-dim">production_cluster / schema.sql</span>
            </div>
            <div className="grid md:grid-cols-3 font-mono text-[11px] leading-6">
              <div className="md:col-span-2 p-5 text-ink-mid overflow-x-auto">
                <pre>{`CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  metadata JSONB
);

-- AI Suggestion: consider adding a GIN index
CREATE INDEX idx_user_metadata ON users USING GIN (metadata);`}</pre>
              </div>
              <div className="border-t md:border-t-0 md:border-l border-base-border p-5 space-y-3">
                <p className="text-[10px] uppercase tracking-widest text-ink-dim">Schema Graph</p>
                <div className="border border-base-border rounded-lg p-3 bg-base-surface2">
                  <p className="text-structure">users</p>
                  <p className="text-ink-dim">id : uuid (PK)</p>
                  <p className="text-ink-dim">email : varchar</p>
                </div>
                <div className="border border-base-border rounded-lg p-3 bg-base-surface2">
                  <p className="text-signal-bright">posts</p>
                  <p className="text-ink-dim">author_id : uuid (FK)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* features */}
      <section className="max-w-6xl mx-auto px-6 py-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map(({ Icon, title, body }) => (
          <div key={title} className="bg-base-surface border border-base-border rounded-xl2 p-5 hover:border-signal/40 transition">
            <div className="w-9 h-9 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright mb-3">
              <Icon size={16} />
            </div>
            <h3 className="font-medium text-sm">{title}</h3>
            <p className="text-xs text-ink-dim mt-1.5 leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto text-center px-6 py-24">
        <h2 className="font-display text-3xl font-semibold">Ready to ship better schemas?</h2>
        <p className="text-ink-dim mt-3">Join engineering teams building their foundation on NexDB.</p>
        <div className="flex items-center justify-center gap-3 mt-7">
          <Link to="/signup" className="rounded-lg bg-nexdb-gradient text-[#050709] font-medium px-5 py-3 shadow-glow-signal hover:brightness-110 transition">
            Start free project
          </Link>
          <button className="rounded-lg border border-base-border px-5 py-3 text-sm hover:border-signal/50 hover:bg-base-surface2 transition">
            Talk to sales
          </button>
        </div>
      </section>

      {/* footer */}
      <footer className="border-t border-base-border px-8 py-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-8">
          <div className="max-w-xs">
            <Logo size={24} />
            <p className="text-xs text-ink-dim mt-3 leading-relaxed">
              Collaborative database design for technical teams, with AI review built in.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-10 text-xs">
            <div className="space-y-2">
              <p className="text-ink-dim uppercase tracking-widest text-[10px] mb-2">Product</p>
              <p className="text-ink-mid">Docs</p>
              <p className="text-ink-mid">Workspace</p>
              <p className="text-ink-mid">API</p>
            </div>
            <div className="space-y-2">
              <p className="text-ink-dim uppercase tracking-widest text-[10px] mb-2">Company</p>
              <p className="text-ink-mid">Support</p>
              <p className="text-ink-mid">Privacy</p>
              <p className="text-ink-mid">Terms</p>
            </div>
          </div>
        </div>
        <p className="text-center text-[11px] text-ink-dim/60 font-mono mt-10">© 2026 NexDB Systems. All rights reserved.</p>
      </footer>
    </div>
  );
}
