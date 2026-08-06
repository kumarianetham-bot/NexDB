import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import Topbar from "../components/Topbar";
import SchemaCanvas from "../components/SchemaCanvas";
import Editor from "@monaco-editor/react";
import { PanelBottomOpen, PanelBottomClose } from "lucide-react";
import { useLang } from "../i18n/LanguageContext";
import { defaultSql } from "../data/mock";
import { schemaFromSql } from "../utils/sqlSchema";

export default function DiagramView() {
  const { t } = useLang();
  const { openMobileSidebar } = useOutletContext();
  const [code, setCode] = useState(defaultSql);
  const [showCode, setShowCode] = useState(false);
  const schema = useMemo(() => schemaFromSql(code), [code]);

  return (
    <div className="flex flex-col min-h-0">
      <Topbar onMenuClick={openMobileSidebar} crumb={<span className="truncate">Diagrams</span>} />

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 flex flex-col min-h-0">
          <div className="h-11 border-b border-base-border flex items-center justify-between px-3 sm:px-4 bg-base-surface shrink-0 gap-2">
            <span className="text-xs font-mono text-ink-mid truncate">Database Diagrams</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCode((s) => !s)}
                className="flex items-center gap-1.5 text-xs text-ink-mid hover:text-ink-hi transition"
              >
                {showCode ? <PanelBottomClose size={14} /> : <PanelBottomOpen size={14} />}
                <span className="hidden sm:inline">{showCode ? t.workspace.hideSql : t.workspace.showSql}</span>
              </button>
            </div>
          </div>

          <div className={showCode ? "h-1/2 min-h-0" : "flex-1 min-h-0"}>
            <SchemaCanvas schema={schema} />
          </div>

          {showCode && (
            <div className="h-1/2 border-t border-base-border min-h-0">
              <Editor
                height="100%"
                defaultLanguage="sql"
                theme="vs-dark"
                value={code}
                onChange={(v) => setCode(v ?? "")}
                options={{ fontSize: 13, minimap: { enabled: false }, scrollBeyondLastLine: false }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
