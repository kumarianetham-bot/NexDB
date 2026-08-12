import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, PlayCircle, Sparkles, Users2, GitBranch, LayoutDashboard,
  XCircle, Network, TrendingUp, ShieldCheck, FileText, MessageSquare,
  Cpu, Boxes, Wand2, Zap, ScanSearch, Brain, Code2, GraduationCap, Rocket,
  Building2, Database, UsersRound, Check, X, Menu,
} from "lucide-react";
import Logo from "../components/Logo";
import Reveal from "../components/Reveal";

/* ---------- content (from the team's draft, unchanged) ---------- */

const problems = [
  "Poor database structure",
  "Data redundancy",
  "Incorrect relationships between tables",
  "Inefficient SQL queries",
  "Missing indexes",
  "Security vulnerabilities",
  "Difficulty understanding normalization",
  "Too much time spent designing and debugging",
];

const generates = [
  { Icon: LayoutDashboard, label: "Database schemas" },
  { Icon: Code2, label: "SQL scripts" },
  { Icon: GitBranch, label: "Table relationships" },
  { Icon: Network, label: "ER diagrams" },
  { Icon: TrendingUp, label: "Optimization recommendations" },
  { Icon: ShieldCheck, label: "Security recommendations" },
  { Icon: FileText, label: "Database documentation" },
];

const steps = [
  {
    n: "01", Icon: MessageSquare, title: "Describe",
    body: "Tell NexDB AI what you want to build.",
    example: "\u201cI want to build an online hospital management system.\u201d",
  },
  {
    n: "02", Icon: Cpu, title: "Analyze",
    body: "The AI analyzes your requirements and identifies entities, attributes, relationships, constraints, and database requirements.",
  },
  {
    n: "03", Icon: Boxes, title: "Generate",
    body: "NexDB AI generates your database schema, SQL scripts, table relationships, and ER diagram.",
  },
  {
    n: "04", Icon: Wand2, title: "Enhance",
    body: "The system reviews the generated database and recommends improvements for performance, security, normalization, indexing, and redundancy.",
  },
];

const flow = ["Your Requirements", "AI Analysis", "Database Design", "SQL + ER Diagram", "AI Optimization", "Better Database"];

const keyFeatures = [
  { Icon: Sparkles, title: "AI Database Generator", body: "Describe your application in natural language and let AI generate a database structure based on your requirements." },
  { Icon: Zap, title: "SQL Optimizer", body: "Analyze SQL queries and receive recommendations that can improve performance and efficiency." },
  { Icon: Boxes, title: "Schema Generator", body: "Automatically generate tables, columns, relationships, primary keys, and foreign keys." },
  { Icon: Network, title: "Visual ER Diagram", body: "Understand your database visually through an interactive Entity Relationship diagram." },
  { Icon: ScanSearch, title: "AI Database Review", body: "NexDB AI analyzes your database and identifies potential performance issues, security problems, redundancy, and poor relationships." },
  { Icon: Brain, title: "RAG-Powered Intelligence", body: "Retrieval-Augmented Generation retrieves relevant database knowledge and best practices before generating recommendations." },
  { Icon: MessageSquare, title: "AI Database Assistant", body: "Ask questions about your database in natural language \u2014 like \u201cIs this database properly normalized?\u201d" },
  { Icon: Users2, title: "Collaboration", body: "Work together with other developers on database projects with real-time collaboration and communication." },
  { Icon: ShieldCheck, title: "Secure Authentication", body: "Protect projects and user information with authentication, authorization, password hashing, and secure API access." },
];

const audiences = [
  { Icon: Code2, title: "Developers", body: "Speed up database development and identify potential problems before they reach production." },
  { Icon: GraduationCap, title: "Students", body: "Learn database design while building real-world projects with AI assistance." },
  { Icon: Rocket, title: "Startups", body: "Build database structures faster without requiring a large database engineering team." },
  { Icon: Building2, title: "Small Businesses", body: "Get access to intelligent database design assistance without hiring expensive specialists." },
  { Icon: Database, title: "Database Engineers", body: "Use AI as an additional tool for analysis, optimization, and documentation." },
  { Icon: UsersRound, title: "Development Teams", body: "Collaborate on database projects and share database knowledge." },
];

const comparison = [
  ["Manual database design", "AI-assisted design"],
  ["Manually write SQL", "AI-generated SQL"],
  ["Manually find problems", "Automated database review"],
  ["Difficult to visualize", "Interactive ER diagrams"],
  ["Search documentation manually", "RAG-powered knowledge retrieval"],
  ["Separate tools", "One integrated platform"],
  ["Time-consuming", "Faster development"],
];

const navLinks = [
  { id: "problem", label: "The problem" },
  { id: "what-it-is", label: "What it is" },
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "who-its-for", label: "Who it's for" },
];

/* ---------- small building blocks ---------- */

function Eyebrow({ children }) {
  return (
    <p className="text-xs font-mono uppercase tracking-widest text-signal-bright mb-3">
      {children}
    </p>
  );
}

function SectionHeading({ eyebrow, children }) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">{children}</h2>
    </div>
  );
}

// Shared hover-lift treatment used across every card grid on the page, for one consistent
// tactile feel (matches the hover behavior already established on Login's feature cards).
const cardHover = "hover:border-signal/40 hover:-translate-y-1 hover:shadow-glow-signal transition-all duration-300";

/* ---------- page ---------- */

export default function Welcome() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    document.documentElement.style.scrollBehavior = "smooth";
    return () => { document.documentElement.style.scrollBehavior = ""; };
  }, []);

  const scrollToSection = (e, id) => {
    e.preventDefault();
    setMobileNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-base-bg text-ink-hi">
      {/* nav — sticky + blurred, with a real mobile menu instead of just dropping the links */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-5 sm:px-8 h-16 border-b border-base-border bg-base-bg/80 backdrop-blur">
        <Logo size={26} />
        <nav className="hidden md:flex items-center gap-7 text-sm text-ink-mid">
          {navLinks.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={(e) => scrollToSection(e, l.id)} className="hover:text-ink-hi transition">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden md:flex items-center gap-3">
          <Link to="/login" className="text-sm text-ink-mid hover:text-ink-hi transition">Log in</Link>
          <Link to="/signup" className="text-sm font-medium rounded-full bg-nexdb-gradient text-[#050709] px-4 py-2 shadow-glow-signal hover:brightness-110 hover:scale-105 active:scale-95 transition">
            Get started
          </Link>
        </div>
        <button onClick={() => setMobileNavOpen((o) => !o)} className="md:hidden text-ink-mid hover:text-ink-hi transition">
          <Menu size={22} />
        </button>
      </header>

      {mobileNavOpen && (
        <div className="md:hidden sticky top-16 z-40 bg-base-bg/95 backdrop-blur border-b border-base-border px-5 py-4 space-y-3 animate-fade-in-up">
          {navLinks.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={(e) => scrollToSection(e, l.id)} className="block text-sm text-ink-mid hover:text-ink-hi transition">
              {l.label}
            </a>
          ))}
          <div className="flex items-center gap-3 pt-2 border-t border-base-border">
            <Link to="/login" onClick={() => setMobileNavOpen(false)} className="text-sm text-ink-mid hover:text-ink-hi transition">Log in</Link>
            <Link to="/signup" onClick={() => setMobileNavOpen(false)} className="text-sm font-medium rounded-full bg-nexdb-gradient text-[#050709] px-4 py-2">
              Get started
            </Link>
          </div>
        </div>
      )}

      {/* hero */}
      <section className="relative overflow-hidden nexdb-grid-bg">
        <div className="absolute -top-24 -right-16 w-96 h-96 rounded-full bg-signal/20 blur-3xl animate-blob" />
        <div className="absolute top-40 -left-24 w-80 h-80 rounded-full bg-structure/15 blur-3xl animate-blob-slow" />
        <div className="absolute inset-0 bg-gradient-to-b from-signal/10 via-transparent to-base-bg pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto text-center px-6 pt-20 sm:pt-24 pb-16">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-mono text-structure border border-structure/30 bg-structure/10 rounded-full px-3 py-1 mb-6 animate-fade-in-up"
          >
            <Sparkles size={12} className="animate-pulse" /> v 1.0 Engine Update Live
          </span>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold leading-tight animate-fade-in-up" style={{ animationDelay: "60ms" }}>
            Build Better Databases.
            <br />
            <span className="bg-clip-text text-transparent bg-nexdb-metal">Faster. With AI.</span>
          </h1>
          <p className="text-ink-dim mt-6 max-w-xl mx-auto leading-relaxed animate-fade-in-up" style={{ animationDelay: "140ms" }}>
            NexDB AI transforms your software requirements into optimized database designs, SQL
            queries, and intelligent recommendations  helping developers build reliable
            databases without starting from scratch.
          </p>

          <div className="flex items-center justify-center gap-3 mt-8 animate-fade-in-up" style={{ animationDelay: "220ms" }}>
            <Link
              to="/signup"
              className="relative overflow-hidden animate-shimmer flex items-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium px-5 py-3 shadow-glow-signal hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              Get started free <ArrowRight size={16} />
            </Link>
            <button className="flex items-center gap-2 rounded-lg border border-base-border px-5 py-3 text-sm hover:border-signal/50 hover:bg-base-surface2 hover:-translate-y-0.5 transition-all">
              <PlayCircle size={16} /> Watch demo
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-8 text-xs font-mono text-ink-dim animate-fade-in-up" style={{ animationDelay: "300ms" }}>
            {["Your idea", "AI analysis", "Database schema", "Optimized SQL"].map((step, i) => (
              <span key={step} className="flex items-center gap-2">
                <span className="border border-base-border rounded-full px-3 py-1 bg-base-surface text-ink-mid">{step}</span>
                {i < 3 && <ArrowRight size={12} className="text-signal-bright" />}
              </span>
            ))}
          </div>
        </div>

        {/* product preview strip */}
        <Reveal className="relative z-10 max-w-5xl mx-auto px-6 pb-24" delay={100}>
          <div className="rounded-xl2 border border-base-border bg-base-surface overflow-hidden shadow-2xl hover:border-signal/30 transition-colors duration-500">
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
        </Reveal>
      </section>

      {/* problem */}
      <section id="problem" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-24">
        <Reveal>
          <SectionHeading eyebrow="The problem">
            Database Design Shouldn't Slow Down Development
          </SectionHeading>
          <p className="text-ink-dim mt-5 max-w-2xl leading-relaxed">
            Designing a database manually can be time-consuming and difficult, especially for
            beginners and developers working under tight deadlines. Common problems include:
          </p>
        </Reveal>

        <Reveal delay={100} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
          {problems.map((p) => (
            <div key={p} className={`flex items-start gap-2.5 bg-base-surface border border-base-border rounded-xl2 p-4 ${cardHover}`}>
              <XCircle size={16} className="text-danger shrink-0 mt-0.5" />
              <p className="text-sm text-ink-mid leading-snug">{p}</p>
            </div>
          ))}
        </Reveal>

        <Reveal delay={200} className="flex items-center gap-4 bg-base-surface2 border border-base-border rounded-xl2 p-6 mt-8">
          <Sparkles size={20} className="text-signal-bright shrink-0" />
          <p className="text-ink-mid leading-relaxed">
            Developers shouldn't have to spend hours solving database design problems that AI can
            help identify and optimize.
          </p>
        </Reveal>
      </section>

      {/* what it is */}
      <section id="what-it-is" className="scroll-mt-20 bg-base-surface/40 border-y border-base-border">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <Reveal>
            <SectionHeading eyebrow="What is NexDB AI?">
              Meet NexDB AI
            </SectionHeading>
            <p className="text-ink-dim mt-5 max-w-2xl leading-relaxed">
              NexDB AI is an intelligent database development assistant designed to help developers
              design, analyze, optimize, and understand databases. Instead of manually designing
              everything from scratch, describe what your application needs in natural language 
              NexDB AI analyzes the requirements and helps generate:
            </p>
          </Reveal>

          <Reveal delay={100} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {generates.map(({ Icon, label }) => (
              <div key={label} className={`flex items-center gap-3 bg-base-surface border border-base-border rounded-xl2 p-4 ${cardHover}`}>
                <div className="w-8 h-8 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright shrink-0">
                  <Icon size={15} />
                </div>
                <p className="text-sm text-ink-mid leading-snug">{label}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* how it works */}
      <section id="how-it-works" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-24">
        <Reveal>
          <SectionHeading eyebrow="How it works">
            From Idea to Database in Minutes
          </SectionHeading>
          <p className="text-ink-dim mt-5 max-w-2xl leading-relaxed">
            A simple 4 step process.
          </p>
        </Reveal>

        <Reveal delay={100} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
          {steps.map(({ n, Icon, title, body, example }) => (
            <div key={n} className={`bg-base-surface border border-base-border rounded-xl2 p-5 ${cardHover}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright">
                  <Icon size={16} />
                </div>
                <span className="text-[11px] font-mono text-ink-dim">{n}</span>
              </div>
              <h3 className="font-medium text-sm">{title}</h3>
              <p className="text-xs text-ink-dim mt-1.5 leading-relaxed">{body}</p>
              {example && (
                <p className="text-[11px] font-mono text-structure mt-3 border-t border-base-border pt-3">{example}</p>
              )}
            </div>
          ))}
        </Reveal>

        <Reveal delay={200} className="flex flex-wrap items-center justify-center gap-2 mt-10 bg-base-surface border border-base-border rounded-xl2 p-6 text-xs font-mono text-ink-mid">
          {flow.map((f, i) => (
            <span key={f} className="flex items-center gap-2">
              <span className="border border-base-border rounded-full px-3 py-1.5 bg-base-surface2">{f}</span>
              {i < flow.length - 1 && <ArrowRight size={12} className="text-signal-bright" />}
            </span>
          ))}
        </Reveal>
      </section>

      {/* features */}
      <section id="features" className="scroll-mt-20 bg-base-surface/40 border-y border-base-border">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <Reveal>
            <SectionHeading eyebrow="Key features">
              Everything You Need to Build Better Databases
            </SectionHeading>
          </Reveal>

          <Reveal delay={100} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
            {keyFeatures.map(({ Icon, title, body }) => (
              <div key={title} className={`bg-base-surface border border-base-border rounded-xl2 p-5 ${cardHover}`}>
                <div className="w-9 h-9 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright mb-3">
                  <Icon size={16} />
                </div>
                <h3 className="font-medium text-sm">{title}</h3>
                <p className="text-xs text-ink-dim mt-1.5 leading-relaxed">{body}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* who it's for */}
      <section id="who-its-for" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-24">
        <Reveal>
          <SectionHeading eyebrow="Who it's for">
            Built for Anyone Working With Databases
          </SectionHeading>
        </Reveal>

        <Reveal delay={100} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
          {audiences.map(({ Icon, title, body }) => (
            <div key={title} className={`bg-base-surface border border-base-border rounded-xl2 p-5 ${cardHover}`}>
              <div className="w-9 h-9 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright mb-3">
                <Icon size={16} />
              </div>
              <h3 className="font-medium text-sm">{title}</h3>
              <p className="text-xs text-ink-dim mt-1.5 leading-relaxed">{body}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* why NexDB AI */}
      <section className="bg-base-surface/40 border-y border-base-border">
        <div className="max-w-4xl mx-auto px-6 py-24">
          <Reveal>
            <SectionHeading eyebrow="Why NexDB AI?">
              Why Developers Choose NexDB AI
            </SectionHeading>
          </Reveal>

          <Reveal delay={100} className="mt-10 bg-base-surface border border-base-border rounded-xl2 overflow-hidden">
            <div className="grid grid-cols-2 text-xs font-mono uppercase tracking-widest text-ink-dim border-b border-base-border">
              <div className="p-4 border-r border-base-border">Traditional Approach</div>
              <div className="p-4 text-signal-bright">NexDB AI</div>
            </div>
            {comparison.map(([before, after]) => (
              <div key={before} className="grid grid-cols-2 text-sm border-b border-base-border last:border-b-0 hover:bg-base-surface2/50 transition-colors">
                <div className="p-4 border-r border-base-border flex items-center gap-2 text-ink-dim">
                  <X size={14} className="text-danger shrink-0" /> {before}
                </div>
                <div className="p-4 flex items-center gap-2 text-ink-mid">
                  <Check size={14} className="text-structure shrink-0" /> {after}
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden nexdb-grid-bg">
        <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[30rem] h-[30rem] rounded-full bg-signal/10 blur-3xl animate-blob-slow" />
        <Reveal className="relative z-10 max-w-3xl mx-auto text-center px-6 py-24">
          <h2 className="font-display text-3xl font-semibold">Ready to ship better schemas?</h2>
          <p className="text-ink-dim mt-3">
            Describe what you're building and let NexDB AI take it from there.
          </p>
          <div className="flex items-center justify-center gap-3 mt-7">
            <Link
              to="/signup"
              className="relative overflow-hidden animate-shimmer rounded-lg bg-nexdb-gradient text-[#050709] font-medium px-5 py-3 shadow-glow-signal hover:brightness-110 hover:-translate-y-0.5 transition-all"
            >
              Start free project
            </Link>
          </div>
        </Reveal>
      </section>

      {/* footer */}
      <footer className="border-t border-base-border px-8 py-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-8">
          <div className="max-w-xs">
            <Logo size={24} />
            <p className="text-xs text-ink-dim mt-3 leading-relaxed">
              Build better databases, faster, with AI.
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