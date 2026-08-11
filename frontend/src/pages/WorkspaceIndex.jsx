import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { DatabaseZap } from "lucide-react";
import Topbar from "../components/Topbar";
import { useLang } from "../i18n/LanguageContext";
import { getMyDebs } from "../api/debs";
import { ApiError } from "../api/client";

// Handles bare "/workspace" (no id) — sends you straight into your most recently updated
// Deb if you have one, otherwise shows a prompt instead of a blank/broken page.
export default function WorkspaceIndex() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const navigate = useNavigate();
  const [state, setState] = useState("loading"); // loading | empty | error
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const debs = await getMyDebs();
        if (cancelled) return;
        if (debs.length > 0) {
          const mostRecent = [...debs].sort(
            (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
          )[0];
          navigate(`/workspace/${mostRecent.debid}`, { replace: true });
        } else {
          setState("empty");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Couldn't load your Debs.");
          setState("error");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [navigate]);

  return (
    <>
      <Topbar onMenuClick={openMobileSidebar} crumb={<span>{t.nav.workspace}</span>} />
      <main className="flex-1 flex items-center justify-center p-6">
        {state === "loading" && (
          <span className="w-6 h-6 rounded-full border-2 border-signal/30 border-t-signal animate-spin" />
        )}
        {state === "error" && (
          <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-4 py-3">{error}</p>
        )}
        {state === "empty" && (
          <div className="border border-dashed border-base-border rounded-xl2 p-8 flex flex-col items-center text-center gap-2 max-w-sm">
            <div className="w-10 h-10 rounded-lg bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright">
              <DatabaseZap size={18} />
            </div>
            <p className="text-sm font-medium">No Debs yet</p>
            <p className="text-xs text-ink-dim">Click "New Query" in the sidebar to create your first database schema.</p>
          </div>
        )}
      </main>
    </>
  );
}