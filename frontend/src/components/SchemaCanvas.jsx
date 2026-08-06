import { useState, useRef, useCallback, useEffect } from "react";
import { KeyRound, Link2, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";


export default function SchemaCanvas({ schema }) {
  const [tables, setTables] = useState(schema.tables);
  const [zoom, setZoom] = useState(1);
  const dragRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    setTables(schema.tables);
  }, [schema]);

  const onPointerDown = (e, name) => {
    const table = tables.find((t) => t.name === name);
    dragRef.current = {
      name,
      offsetX: e.clientX - table.x * zoom,
      offsetY: e.clientY - table.y * zoom,
    };
  };

  const onPointerMove = useCallback(
    (e) => {
      if (!dragRef.current) return;
      const { name, offsetX, offsetY } = dragRef.current;
      setTables((prev) =>
        prev.map((t) =>
          t.name === name
            ? { ...t, x: (e.clientX - offsetX) / zoom, y: (e.clientY - offsetY) / zoom }
            : t
        )
      );
    },
    [zoom]
  );

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const nodeCenter = (t) => ({ x: t.x + 90, y: t.y + 24 });

  return (
    <div
      ref={containerRef}
      onMouseMove={onPointerMove}
      onMouseUp={onPointerUp}
      onMouseLeave={onPointerUp}
      className="relative w-full h-full nexdb-grid-bg bg-base-bg overflow-hidden select-none"
    >
      {tables.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-ink-dim">
          Add a <code className="mx-1 text-signal-bright">CREATE TABLE</code> statement to draw your database schema.
        </div>
      )}

      {/* connector overlay */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
      <linearGradient id="edgeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="rgb(var(--nexdb-signal-rgb))" />
            <stop offset="1" stopColor="rgb(var(--nexdb-structure-rgb))" />
          </linearGradient>
        </defs>
        {schema.links.map((link, i) => {
          const from = tables.find((t) => t.name === link.from);
          const to = tables.find((t) => t.name === link.to);
          if (!from || !to) return null;
          const a = nodeCenter(from);
          const b = nodeCenter(to);
          return (
            <line
              key={i}
              x1={a.x * zoom}
              y1={a.y * zoom}
              x2={b.x * zoom}
              y2={b.y * zoom}
              stroke="url(#edgeGrad)"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              opacity="0.8"
            />
          );
        })}
      </svg>

      {/* table nodes */}
      {tables.map((t) => (
        <div
          key={t.name}
          onMouseDown={(e) => onPointerDown(e, t.name)}
          style={{ left: t.x * zoom, top: t.y * zoom, transform: `scale(${zoom})`, transformOrigin: "top left" }}
          className="absolute w-[180px] bg-base-surface border border-base-border rounded-lg shadow-lg cursor-grab active:cursor-grabbing hover:border-signal/50 transition-colors"
        >
          <div className="flex items-center gap-2 px-3 py-2 border-b border-base-border bg-base-surface2 rounded-t-lg">
            <span className="w-2 h-2 rounded-sm bg-structure" />
            <span className="text-sm font-mono text-ink-hi">{t.name}</span>
          </div>
          <div className="px-3 py-2 space-y-1">
            {t.fields.map((f) => (
              <div key={f.name} className="flex items-center justify-between text-[11px] font-mono">
                <span className="flex items-center gap-1 text-ink-mid">
                  {f.pk && <KeyRound size={10} className="text-amber" />}
                  {f.fk && <Link2 size={10} className="text-signal-bright" />}
                  {f.name}
                </span>
                <span className="text-ink-dim">{f.type}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* zoom controls */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1 bg-base-surface border border-base-border rounded-lg p-1">
        <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} className="p-1.5 text-ink-mid hover:text-ink-hi">
          <ZoomOut size={15} />
        </button>
        <span className="text-xs font-mono text-ink-dim w-10 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.min(1.8, z + 0.1))} className="p-1.5 text-ink-mid hover:text-ink-hi">
          <ZoomIn size={15} />
        </button>
        <button onClick={() => setZoom(1)} className="p-1.5 text-ink-mid hover:text-ink-hi">
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  );
}
