import { useState, useEffect, useMemo } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Search, ChevronDown, UploadCloud, Lock, Globe2, Activity, GitFork } from "lucide-react";
import Topbar from "../components/Topbar";
import { useLang } from "../i18n/LanguageContext";
import { getPublicDebs, forkDeb } from "../api/debs";
import { ApiError } from "../api/client";

export default function Explore() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const navigate = useNavigate();

  const [debs, setDebs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [forkingId, setForkingId] = useState(null);
  const [forkError, setForkError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getPublicDebs({ limit: 50, offset: 0 });
        if (!cancelled) setDebs(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Couldn't load public Debs.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return debs;
    return debs.filter(
      (d) => d.title?.toLowerCase().includes(q) || d.description?.toLowerCase().includes(q)
    );
  }, [debs, query]);

  const handleFork = async (debId) => {
    setForkError("");
    setForkingId(debId);
    try {
      const forked = await forkDeb(debId);
      // Land straight in the new copy, owned by the current user.
      navigate(`/workspace/${forked.debid}`);
    } catch (err) {
      setForkError(err instanceof ApiError ? err.message : "Couldn't fork this Deb.");
      setForkingId(null);
    }
  };

  return (
    <>
      <Topbar onMenuClick={openMobileSidebar} crumb={<span>{t.nav.explore}</span>} />

      <main className="flex-1 overflow-y-auto scroll-thin p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold">{t.explore.title}</h1>
            <p className="text-ink-dim text-sm mt-1 max-w-lg">{t.explore.subtitle}</p>
          </div>
          <button className="flex items-center gap-2 text-sm border border-base-border rounded-lg px-3 py-2 text-ink-mid hover:text-ink-hi hover:border-signal/50 transition">
            {t.explore.sortBy}: Most Recent <ChevronDown size={14} />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2 bg-base-surface border border-base-border rounded-lg px-4 py-3 max-w-2xl">
          <Search size={16} className="text-ink-dim" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.explore.search}
            className="bg-transparent outline-none text-sm w-full placeholder:text-ink-dim"
          />
        </div>

        {error && (
          <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2 mt-5 max-w-2xl">{error}</p>
        )}
        {forkError && (
          <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2 mt-5 max-w-2xl">{forkError}</p>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mt-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-base-surface border border-base-border rounded-xl2 p-5 h-[168px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mt-6">
            {filtered.map((d) => (
              <div key={d.debid} className="bg-base-surface border border-base-border rounded-xl2 p-5 hover:border-structure/40 transition flex flex-col">
                <div className="flex items-center justify-between text-xs text-ink-dim font-mono">
                  <span className="flex items-center gap-1">
                    <Globe2 size={13} className="text-structure" /> public
                  </span>
                  <span className={`flex items-center gap-1 ${d.health_score >= 70 ? "text-structure" : "text-amber"}`}>
                    <Activity size={13} /> {d.health_score ?? "—"}
                  </span>
                </div>
                <h3 className="font-display font-semibold mt-3 truncate">{d.title}</h3>
                <p className="text-xs text-ink-dim mt-1.5 leading-relaxed flex-1 line-clamp-3">{d.description || "No description"}</p>
                <button
                  onClick={() => handleFork(d.debid)}
                  disabled={forkingId === d.debid}
                  className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium border border-signal/30 text-signal-bright rounded-lg py-2 hover:bg-signal/10 transition disabled:opacity-60"
                >
                  {forkingId === d.debid ? (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-signal-bright/30 border-t-signal-bright animate-spin" />
                  ) : (
                    <GitFork size={13} />
                  )}
                  {forkingId === d.debid ? "Forking…" : "Fork this Deb"}
                </button>
              </div>
            ))}

            {!loading && filtered.length === 0 && !error && (
              <div className="col-span-full border border-dashed border-base-border rounded-xl2 p-10 flex flex-col items-center text-center gap-2">
                <Lock size={20} className="text-ink-dim" />
                <p className="text-sm font-medium">{query ? "No matching public Debs" : "No public Debs yet"}</p>
                <p className="text-xs text-ink-dim max-w-xs">
                  {query ? "Try a different search term." : "Debs marked \"Public\" when created will show up here for anyone to discover."}
                </p>
              </div>
            )}

            <div className="border border-dashed border-base-border rounded-xl2 p-5 flex flex-col items-center justify-center text-center gap-2 hover:border-signal/40 transition cursor-pointer">
              <UploadCloud className="text-ink-dim" size={26} />
              <p className="text-sm font-medium">{t.explore.contribute}</p>
              <p className="text-xs text-ink-dim">{t.explore.contributeBody}</p>
            </div>
          </div>
        )}
      </main>
    </>
  );
}