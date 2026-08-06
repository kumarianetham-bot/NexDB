import { useOutletContext } from "react-router-dom";
import { Search, Star, GitFork, UploadCloud, ChevronDown } from "lucide-react";
import Topbar from "../components/Topbar";
import { useLang } from "../i18n/LanguageContext";
import { publicDebs } from "../data/mock";

export default function Explore() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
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
              {t.explore.sortBy}: Most Popular <ChevronDown size={14} />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-2 bg-base-surface border border-base-border rounded-lg px-4 py-3 max-w-2xl">
            <Search size={16} className="text-ink-dim" />
            <input placeholder={t.explore.search} className="bg-transparent outline-none text-sm w-full placeholder:text-ink-dim" />
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mt-6">
            {publicDebs.map((d) => (
              <div key={d.name} className="bg-base-surface border border-base-border rounded-xl2 p-5 hover:border-structure/40 transition flex flex-col">
                <div className="flex items-center justify-between text-xs text-ink-dim font-mono">
                  <span className="flex items-center gap-1"><Star size={13} className="text-amber" /> {d.stars}</span>
                  <span className="flex items-center gap-1"><GitFork size={13} /> {d.forks}</span>
                </div>
                <h3 className="font-display font-semibold mt-3">{d.name}</h3>
                <p className="text-xs text-ink-dim mt-1.5 leading-relaxed flex-1">{d.desc}</p>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {d.tags.map((tag) => (
                    <span key={tag} className="text-[10px] font-mono text-ink-mid border border-base-border rounded-full px-2 py-0.5">{tag}</span>
                  ))}
                </div>
                <button className="mt-4 text-xs font-medium border border-signal/30 text-signal-bright rounded-lg py-2 hover:bg-signal/10 transition">Fork this Deb</button>
              </div>
            ))}

            <div className="border border-dashed border-base-border rounded-xl2 p-5 flex flex-col items-center justify-center text-center gap-2 hover:border-signal/40 transition cursor-pointer">
              <UploadCloud className="text-ink-dim" size={26} />
              <p className="text-sm font-medium">{t.explore.contribute}</p>
              <p className="text-xs text-ink-dim">{t.explore.contributeBody}</p>
            </div>
          </div>
        </main>
    </>
  );
}