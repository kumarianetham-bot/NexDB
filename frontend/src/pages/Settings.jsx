import { useState, useEffect, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { User, Globe, Palette, Sparkles, Bell, ShieldCheck, AlertTriangle, Info, Mail, Github, Twitter, Camera } from "lucide-react";
import Topbar from "../components/Topbar";
import { useLang } from "../i18n/LanguageContext";
import { useProfile } from "../context/ProfileContext";

function Section({ icon: Icon, title, children }) {
  return (
    <div className="bg-base-surface border border-base-border rounded-xl2 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon size={16} className="text-signal-bright" />
        <h3 className="font-medium text-sm">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-10 h-5.5 rounded-full relative transition-colors ${checked ? "bg-nexdb-gradient" : "bg-base-surface2 border border-base-border"}`}
      style={{ height: 22 }}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${checked ? "left-[19px]" : "left-0.5"}`} />
    </button>
  );
}

// Each preset carries both the hex + RGB-triplet values so Tailwind's opacity
// modifiers (border-signal/30 etc.) keep working when the accent changes.
const colorPresets = [
  { id: 'default', name: 'Default', signal: '#2E6BFF', signalRgb: '46, 107, 255', structure: '#21D4B4', structureRgb: '33, 212, 180', bright: '#6E9BFF', brightRgb: '110, 155, 255', alloy: '#C8D2E0', alloyRgb: '200, 210, 224' },
  { id: 'teal', name: 'Teal', signal: '#0EA5A4', signalRgb: '14, 165, 164', structure: '#06B6D4', structureRgb: '6, 182, 212', bright: '#5EEAD4', brightRgb: '94, 234, 212', alloy: '#94A3B8', alloyRgb: '148, 163, 184' },
  { id: 'purple', name: 'Purple', signal: '#7C3AED', signalRgb: '124, 58, 237', structure: '#8B5CF6', structureRgb: '139, 92, 246', bright: '#A78BFA', brightRgb: '167, 139, 250', alloy: '#C7B3E6', alloyRgb: '199, 179, 230' },
  { id: 'rose', name: 'Rose', signal: '#E11D48', signalRgb: '225, 29, 72', structure: '#F59E0B', structureRgb: '245, 158, 11', bright: '#FB7185', brightRgb: '251, 113, 133', alloy: '#E7C6C9', alloyRgb: '231, 198, 201' },
  { id: 'emerald', name: 'Emerald', signal: '#059669', signalRgb: '5, 150, 105', structure: '#10B981', structureRgb: '16, 185, 129', bright: '#34D399', brightRgb: '52, 211, 153', alloy: '#A7D7C5', alloyRgb: '167, 215, 197' },
];

// The three project themes — each shows a live mini-preview of the actual app shell.
const themeOptions = [
  { id: "default", name: "Default", bg: "#0A0D12", surface: "#10141C", surface2: "#161B26", border: "#1F2733", text: "#EAF0FF" },
  { id: "deep-dark", name: "Deep Black", bg: "#05050a", surface: "#0b0b10", surface2: "#111217", border: "#15161b", text: "#EAF0FF" },
  { id: "white", name: "White", bg: "#FFFFFF", surface: "#F7F8FA", surface2: "#EFEFF2", border: "#E0E3EA", text: "#10141C" },
];

function ThemeCard({ theme, accent, active, onClick }) {
  const grad = `linear-gradient(135deg, ${accent.signal}, ${accent.structure})`;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-xl border-2 overflow-hidden transition ${
        active ? "border-signal-bright shadow-glow-signal" : "border-base-border hover:border-signal/40"
      }`}
    >
      {/* mini app preview */}
      <div className="h-24 p-2" style={{ background: theme.bg }}>
        <div
          className="flex items-center gap-1 mb-1.5 px-1.5 py-1"
          style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderBottom: "none", borderTopLeftRadius: 6, borderTopRightRadius: 6 }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: theme.text, opacity: 0.3 }} />
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: theme.text, opacity: 0.3 }} />
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: theme.text, opacity: 0.3 }} />
          <span className="ml-auto h-1 w-10 rounded" style={{ background: theme.border }} />
        </div>
        <div className="flex gap-1.5">
          <div className="w-1/4 flex flex-col gap-1 p-1" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderRadius: 5 }}>
            <span className="h-1 rounded" style={{ background: grad }} />
            <span className="h-1 rounded" style={{ background: theme.border }} />
            <span className="h-1 rounded" style={{ background: theme.border }} />
          </div>
          <div className="flex-1 flex flex-col gap-1 p-1" style={{ background: theme.surface2, border: `1px solid ${theme.border}`, borderRadius: 5 }}>
            <span className="h-1.5 rounded" style={{ background: grad }} />
            <span className="h-1 rounded" style={{ background: theme.border }} />
            <span className="h-1 rounded" style={{ background: theme.border, width: "70%" }} />
            <span className="h-1 rounded mt-auto" style={{ background: theme.border, width: "40%" }} />
          </div>
        </div>
      </div>
      <div
        className="px-3 py-2 text-xs font-medium flex items-center justify-between"
        style={{ background: theme.surface, borderTop: `1px solid ${theme.border}`, color: theme.text }}
      >
        {theme.name}
        {active && <span className="w-2 h-2 rounded-full" style={{ background: grad }} />}
      </div>
    </button>
  );
}

const applyPresetVars = (preset) => {
  document.documentElement.style.setProperty('--nexdb-signal', preset.signal);
  document.documentElement.style.setProperty('--nexdb-signal-rgb', preset.signalRgb);
  document.documentElement.style.setProperty('--nexdb-signal-bright', preset.bright);
  document.documentElement.style.setProperty('--nexdb-signal-bright-rgb', preset.brightRgb);
  document.documentElement.style.setProperty('--nexdb-structure', preset.structure);
  document.documentElement.style.setProperty('--nexdb-structure-rgb', preset.structureRgb);
  document.documentElement.style.setProperty('--nexdb-alloy', preset.alloy);
  document.documentElement.style.setProperty('--nexdb-alloy-rgb', preset.alloyRgb);
};

const getInitialPreset = () => {
  if (typeof window === "undefined") return 'default';
  return localStorage.getItem("nexdb-color-preset") || "default";
};

const getInitialTheme = () => {
  if (typeof window === "undefined") return "deep-dark";
  return localStorage.getItem("nexdb-theme") || "deep-dark";
};

export default function Settings() {
  const { t, lang, setLang } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const {
    profile,
    saveProfile,
    uploadAvatar,
    isSaving,
    isUploadingAvatar,
    error,
    initials,
  } = useProfile();

  // Local drafts for Name/Bio — the API needs an explicit Save, not live-typing network
  // calls. profile.name/bio arrive asynchronously (after /auth/me resolves), so keep
  // these in sync whenever the real values land.
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setBio(profile.bio);
  }, [profile.name, profile.bio]);

  const [notif, setNotif] = useState(true);
  const [aiSuggest, setAiSuggest] = useState(true);
  const [aiAutoApply, setAiAutoApply] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);
  const [selectedPreset, setSelectedPreset] = useState(getInitialPreset);
  const avatarInputRef = useRef(null);

  const activePreset = colorPresets.find((p) => p.id === selectedPreset) || colorPresets[0];

  const applyTheme = (tname) => {
    document.documentElement.classList.remove("theme-deep-dark", "theme-white");
    if (tname === "deep-dark") document.documentElement.classList.add("theme-deep-dark");
    if (tname === "white") document.documentElement.classList.add("theme-white");
    localStorage.setItem("nexdb-theme", tname);
    setTheme(tname);
  };

  const applyColorPreset = (id) => {
    const preset = colorPresets.find((p) => p.id === id);
    if (!preset) return;
    applyPresetVars(preset);
    localStorage.setItem("nexdb-color-preset", id);
    setSelectedPreset(id);
  };

  // Restore persisted theme + accent on mount
  useEffect(() => {
    applyTheme(getInitialTheme());
    const saved = getInitialPreset();
    const preset = colorPresets.find((p) => p.id === saved);
    if (preset) applyPresetVars(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real multipart upload to /users/me/avatar instead of a local FileReader/localStorage
  // round trip. uploadAvatar() updates the shared account state on success.
  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    try {
      await uploadAvatar(file);
    } catch {
      // failure is already captured in `error` from useProfile and rendered below
    } finally {
      e.target.value = ""; // allow re-selecting the same file
    }
  };

  const handleSave = async () => {
    try {
      await saveProfile({ name, bio });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // failure is already captured in `error` from useProfile and rendered below
    }
  };

  return (
    <>
      <Topbar onMenuClick={openMobileSidebar} crumb={<span>{t.nav.settings}</span>} />

        <main className="flex-1 overflow-y-auto scroll-thin p-6 max-w-3xl space-y-5">
          <div>
            <h1 className="font-display text-2xl font-semibold">{t.settings.title}</h1>
            <p className="text-ink-dim text-sm mt-1">{t.settings.subtitle}</p>
          </div>

          <Section icon={User} title={t.settings.profile}>
            <div className="flex flex-col sm:flex-row gap-6">
              {/* Side column: bigger photo, with About you stacked directly underneath it */}
              <div className="w-full sm:w-52 shrink-0 flex flex-col items-center sm:items-start gap-3">
                <div className="relative group">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                    className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-nexdb-metal flex items-center justify-center text-[#050709] font-semibold text-3xl relative border-2 border-transparent hover:border-signal/50 transition disabled:cursor-wait"
                    title="Change profile photo"
                  >
                    {profile.avatar ? (
                      <img src={profile.avatar} alt="Your profile" className="w-full h-full object-cover" />
                    ) : (
                      initials
                    )}
                    <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      {isUploadingAvatar ? (
                        <span className="text-white text-[10px]">Uploading…</span>
                      ) : (
                        <Camera size={22} className="text-white" />
                      )}
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="text-[11px] text-signal-bright hover:underline disabled:opacity-60"
                >
                  {isUploadingAvatar ? "Uploading…" : profile.avatar ? "Change photo" : "Add photo"}
                </button>

                <div className="w-full mt-1">
                  <label className="text-[11px] text-ink-dim uppercase tracking-wide">About you</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    maxLength={240}
                    placeholder="What do you work on? Your specialties, timezone…"
                    className="mt-1 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2 text-xs outline-none focus:border-signal resize-none placeholder:text-ink-dim/60"
                  />
                  <p className="text-[10px] text-ink-dim mt-1">{(bio || "").length}/240</p>
                </div>
              </div>

              {/* Name + email */}
              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <label className="text-[11px] text-ink-dim uppercase tracking-wide">Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2 text-sm outline-none focus:border-signal"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-ink-dim uppercase tracking-wide">Email</label>
                  <input
                    value={profile.email}
                    disabled
                    title="Email can't be changed here yet"
                    className="mt-1 w-full bg-base-surface2/50 border border-base-border rounded-lg px-3 py-2 text-sm text-ink-dim outline-none cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </Section>

          <Section icon={Globe} title={t.settings.language}>
            <div className="flex gap-3">
              {["en", "fr"].map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`flex-1 text-sm rounded-lg py-2.5 border transition ${
                    lang === l ? "bg-nexdb-gradient-soft border-signal/50 text-ink-hi" : "border-base-border text-ink-mid hover:text-ink-hi"
                  }`}
                >
                  {l === "en" ? "English" : "Français"}
                </button>
              ))}
            </div>
          </Section>

          <Section icon={Palette} title={t.settings.appearance}>
            <div className="space-y-5">
              {/* Project theme — pick the look of the whole app from live previews */}
              <div>
                <p className="text-[11px] uppercase tracking-widest text-ink-dim mb-2">Project theme</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {themeOptions.map((th) => (
                    <ThemeCard
                      key={th.id}
                      theme={th}
                      accent={activePreset}
                      active={theme === th.id}
                      onClick={() => applyTheme(th.id)}
                    />
                  ))}
                </div>
              </div>

              {/* Accent color — tint for buttons, active nav, links */}
              <div className="flex items-center gap-3 flex-wrap">
                <p className="text-[11px] uppercase tracking-widest text-ink-dim">Accent color</p>
                <div className="flex items-center gap-2">
                  {colorPresets.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => applyColorPreset(p.id)}
                      title={p.name}
                      className={`w-8 h-8 rounded-full border-2 transition flex items-center justify-center ${
                        selectedPreset === p.id ? "border-signal-bright scale-110" : "border-base-border hover:scale-105"
                      }`}
                      style={{ background: `linear-gradient(135deg, ${p.signal}, ${p.structure})` }}
                    />
                  ))}
                </div>
                <span className="text-xs text-ink-dim font-mono">{activePreset.name}</span>
              </div>
            </div>
          </Section>

          <Section icon={Sparkles} title={t.settings.aiAssistant}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink-mid">Suggest schema optimizations automatically</span>
                <Toggle checked={aiSuggest} onChange={setAiSuggest} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink-mid">Auto-apply low-risk AI fixes</span>
                <Toggle checked={aiAutoApply} onChange={setAiAutoApply} />
              </div>
            </div>
          </Section>

          <Section icon={Bell} title={t.settings.notifications}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-mid">Email me about schema conflicts &amp; anomalies</span>
              <Toggle checked={notif} onChange={setNotif} />
            </div>
          </Section>

          <Section icon={ShieldCheck} title={t.settings.security}>
            <button className="text-sm border border-base-border rounded-lg px-3 py-2 text-ink-mid hover:text-ink-hi hover:border-signal/50 transition">
              Change password
            </button>
          </Section>

          <Section icon={Info} title={t.settings.about}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-nexdb-gradient-soft border border-signal/30 flex items-center justify-center text-signal-bright shrink-0">
                <Info size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink-hi">NexDB</p>
                <p className="text-xs text-ink-dim mt-1 leading-relaxed">{t.settings.aboutBody}</p>
                <div className="flex items-center gap-4 mt-3 text-ink-mid">
                  <a href="mailto:hello@nexdb.dev" className="flex items-center gap-1.5 text-xs hover:text-signal-bright transition">
                    <Mail size={13} /> hello@nexdb.dev
                  </a>
                  <span className="flex items-center gap-1.5 text-xs text-ink-mid">
                    <Github size={13} /> github.com/nexdb
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-ink-mid">
                    <Twitter size={13} /> @nexdb
                  </span>
                </div>
                <p className="text-[10px] font-mono text-ink-dim/70 mt-2">NexDB v2.4.0-stable · Built with React, Vite &amp; Tailwind</p>
              </div>
            </div>
          </Section>

          <div className="bg-base-surface border border-danger/30 rounded-xl2 p-5">
            <div className="flex items-center gap-2 mb-2 text-danger">
              <AlertTriangle size={16} />
              <h3 className="font-medium text-sm">{t.settings.danger}</h3>
            </div>
            <p className="text-xs text-ink-dim mb-3">Deleting your workspace removes all Debs and cannot be undone.</p>
            <button className="text-sm border border-danger/40 text-danger rounded-lg px-3 py-2 hover:bg-danger/10 transition">Delete workspace</button>
          </div>

          {error && <p className="text-xs text-danger">{error}</p>}

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full sm:w-auto bg-nexdb-gradient text-[#050709] font-medium rounded-lg px-5 py-2.5 shadow-glow-signal hover:brightness-110 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? "Saving…" : saved ? "Saved ✓" : t.settings.save}
          </button>
        </main>
    </>
  );
}