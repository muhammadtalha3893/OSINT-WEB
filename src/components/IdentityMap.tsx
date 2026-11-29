import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ExternalLink, ShieldOff, MousePointerClick } from 'lucide-react';
import type { Adapter, ScanResult, ScanRun, Verdict } from '../lib/types';
import { VERDICT_META, reasonLabel, fmtMs, fmtTime } from '../lib/api';
import { VerdictBadge, CategoryChip } from './ui';

const COLORS: Record<Verdict, string> = { EXISTS: '#00FF88', UNKNOWN: '#FFC24B', NOT_FOUND: '#44607E' };

interface NodePos { x: number; y: number; }

function NodeDetail({ r, adapter, onClose }: { r: ScanResult; adapter?: Adapter; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold text-bright">{r.site}</p>
          <p className="truncate font-mono text-xs text-mute">{r.domain}</p>
        </div>
        <button onClick={onClose} aria-label="Close panel" className="rounded border border-line p-1.5 text-mute hover:text-bright">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <VerdictBadge verdict={r.verdict} />
        <CategoryChip category={r.category} />
      </div>
      <p className="text-sm text-fog">{reasonLabel(r.reason)}</p>
      <dl className="grid grid-cols-2 gap-2 font-mono text-xs">
        <div className="rounded border border-line bg-ink/60 p-2">
          <dt className="text-mute">HTTP</dt>
          <dd className="text-bright">{r.http_status ?? '—'}</dd>
        </div>
        <div className="rounded border border-line bg-ink/60 p-2">
          <dt className="text-mute">Latency</dt>
          <dd className="text-bright">{fmtMs(r.latency_ms)}</dd>
        </div>
        <div className="col-span-2 rounded border border-line bg-ink/60 p-2">
          <dt className="text-mute">Checked</dt>
          <dd className="text-bright">{fmtTime(r.checked_at)}</dd>
        </div>
      </dl>
      {r.evidence_url && (
        <a
          href={r.evidence_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded border border-inf/30 bg-inf/5 px-3 py-2 text-sm text-inf transition hover:bg-inf/10"
        >
          <ExternalLink className="h-4 w-4" />
          Open evidence surface
        </a>
      )}
      {adapter?.opt_out_url && (
        <a
          href={adapter.opt_out_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded border border-line2 px-3 py-2 text-sm text-fog transition hover:border-neon/40 hover:text-neon"
        >
          <ShieldOff className="h-4 w-4" />
          Opt-out / delete on {r.site}
        </a>
      )}
      {adapter?.opt_out_note && <p className="text-xs leading-relaxed text-mute">{adapter.opt_out_note}</p>}
    </div>
  );
}

export default function IdentityMap({ results, run, adapters }: { results: ScanResult[]; run: ScanRun; adapters: Map<number, Adapter> }) {
  const [selected, setSelected] = useState<ScanResult | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [showCleared, setShowCleared] = useState(false);

  const visible = useMemo(
    () => {
      // Dedupe by adapter (email-pivot rows can repeat an adapter per handle);
      // keep the strongest verdict so each site is one node.
      const rank: Record<string, number> = { EXISTS: 0, UNKNOWN: 1, NOT_FOUND: 2 };
      const byAdapter = new Map<number, ScanResult>();
      for (const r of results) {
        if (!showCleared && r.verdict === 'NOT_FOUND') continue;
        const prev = byAdapter.get(r.adapter_id);
        if (!prev || rank[r.verdict] < rank[prev.verdict]) byAdapter.set(r.adapter_id, r);
      }
      return [...byAdapter.values()];
    },
    [results, showCleared]
  );

  const layout = useMemo(() => {
    const W = 880, H = 640, cx = W / 2, cy = H / 2;
    const cats = Array.from(new Set(visible.map((r) => r.category))).sort();
    const n = Math.max(1, cats.length);
    const sector = (Math.PI * 2) / n;
    const catPos = new Map<string, NodePos>();
    const sitePos = new Map<number, NodePos>();
    cats.forEach((c, i) => {
      const ang = -Math.PI / 2 + i * sector;
      catPos.set(c, { x: cx + Math.cos(ang) * 150, y: cy + Math.sin(ang) * 150 });
      const members = visible.filter((r) => r.category === c);
      members.forEach((r, j) => {
        const a = ang - sector * 0.42 + ((j + 0.5) / members.length) * sector * 0.84;
        const rad = 268 + (j % 3) * 20;
        sitePos.set(r.adapter_id, { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
      });
    });
    return { W, H, cx, cy, cats, catPos, sitePos };
  }, [visible]);

  const clearedCount = results.filter((r) => r.verdict === 'NOT_FOUND').length;
  const selectedAdapter = selected ? adapters.get(selected.adapter_id) : undefined;

  if (results.length === 0) {
    return (
      <div className="panel rounded-xl p-10 text-center text-mute">
        <MousePointerClick className="mx-auto mb-3 h-6 w-6" />
        No results to map yet.
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="panel relative overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-neon"><span className="h-2 w-2 rounded-full bg-neon" /> Exists</span>
            <span className="flex items-center gap-1.5 text-warn"><span className="h-2 w-2 rounded-full bg-warn" /> Unknown</span>
            <span className="flex items-center gap-1.5 text-mute"><span className="h-2 w-2 rounded-full bg-[#44607E]" /> Cleared</span>
            <span className="flex items-center gap-1.5 text-inf"><span className="h-2 w-2 rounded-full bg-inf" /> Category</span>
          </div>
          <button
            onClick={() => setShowCleared(!showCleared)}
            className={`rounded border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition ${showCleared ? 'border-neon/40 text-neon' : 'border-line text-mute hover:text-fog'}`}
          >
            {showCleared ? 'Hide' : 'Show'} cleared ({clearedCount})
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-mute">
            Every probed surface came back NOT FOUND. Toggle “Show cleared” to map the full scan.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${layout.W} ${layout.H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Identity pivot map"
            onClick={() => setSelected(null)}
          >
            <defs>
              <filter id="nodeGlow" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {layout.cats.map((c) => {
              const p = layout.catPos.get(c)!;
              return <line key={'e-' + c} x1={layout.cx} y1={layout.cy} x2={p.x} y2={p.y} stroke="#1E3550" strokeWidth={1.2} />;
            })}

            {visible.map((r) => {
              const p = layout.sitePos.get(r.adapter_id);
              const cp = layout.catPos.get(r.category);
              if (!p || !cp) return null;
              return (
                <line
                  key={'se-' + r.adapter_id}
                  x1={cp.x}
                  y1={cp.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={COLORS[r.verdict]}
                  strokeOpacity={r.verdict === 'NOT_FOUND' ? 0.18 : 0.4}
                  strokeWidth={1}
                />
              );
            })}

            {layout.cats.map((c) => {
              const p = layout.catPos.get(c)!;
              const count = visible.filter((r) => r.category === c).length;
              const ang = Math.atan2(p.y - layout.cy, p.x - layout.cx);
              const lx = layout.cx + Math.cos(ang) * 196;
              const ly = layout.cy + Math.sin(ang) * 196;
              return (
                <g key={'c-' + c}>
                  <circle cx={p.x} cy={p.y} r={9} fill="#0A1322" stroke="#00E5FF" strokeWidth={1.4} />
                  <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill="#00E5FF" fillOpacity={0.85} fontSize={11} fontFamily="IBM Plex Mono, monospace">
                    {c} ({count})
                  </text>
                </g>
              );
            })}

            {visible.map((r) => {
              const p = layout.sitePos.get(r.adapter_id);
              if (!p) return null;
              const isSel = selected?.adapter_id === r.adapter_id;
              const isHov = hovered === r.adapter_id;
              return (
                <g
                  key={'n-' + r.adapter_id}
                  className="cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); setSelected(r); }}
                  onMouseEnter={() => setHovered(r.adapter_id)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <title>{`${r.site} — ${VERDICT_META[r.verdict].label}`}</title>
                  {isSel && <circle cx={p.x} cy={p.y} r={11} fill="none" stroke={COLORS[r.verdict]} strokeWidth={1.5} strokeOpacity={0.8} />}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHov ? 7 : 5.5}
                    fill={COLORS[r.verdict]}
                    fillOpacity={r.verdict === 'NOT_FOUND' ? 0.55 : 1}
                    stroke="#05080F"
                    strokeWidth={1.5}
                    filter={r.verdict === 'EXISTS' ? 'url(#nodeGlow)' : undefined}
                  />
                  {(isHov || isSel) && (
                    <text x={p.x + 10} y={p.y - 8} fontSize={11} fontFamily="IBM Plex Mono, monospace" fill="#EAF4FF" stroke="#05080F" strokeWidth={3} paintOrder="stroke">
                      {r.site}
                    </text>
                  )}
                </g>
              );
            })}

            <circle cx={layout.cx} cy={layout.cy} r={30} fill="#0A1322" stroke="#00FF88" strokeWidth={1.6} filter="url(#nodeGlow)" />
            <text x={layout.cx} y={layout.cy - 2} textAnchor="middle" fill="#00FF88" fontSize={10} fontFamily="IBM Plex Mono, monospace" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {run.identity_type}
            </text>
            <text x={layout.cx} y={layout.cy + 12} textAnchor="middle" fill="#EAF4FF" fontSize={10} fontFamily="IBM Plex Mono, monospace">
              {run.identity_masked.length > 14 ? run.identity_masked.slice(0, 13) + '…' : run.identity_masked}
            </text>
          </svg>
        )}

        <p className="border-t border-line/70 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-mute">
          {visible.length} nodes · {layout.cats.length} categories · click a node to inspect
        </p>
      </div>

      {/* Desktop side panel */}
      <aside data-testid="map-panel" className="panel hidden self-start rounded-xl p-5 lg:block">
        {selected ? (
          <NodeDetail r={selected} adapter={selectedAdapter} onClose={() => setSelected(null)} />
        ) : (
          <div className="py-8 text-center">
            <MousePointerClick className="mx-auto mb-3 h-6 w-6 text-mute" />
            <p className="text-sm text-mute">Select a node to inspect its evidence, verdict reasoning, and opt-out path.</p>
          </div>
        )}
      </aside>

      {/* Mobile bottom sheet */}
      <AnimatePresence>
        {selected && (
          <div className="lg:hidden">
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/65"
              onClick={() => setSelected(null)}
            />
            <motion.div
              key="sheet"
              data-testid="map-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[72vh] overflow-y-auto rounded-t-2xl border-t border-line2 bg-panel2 p-5 pb-8"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line2" />
              <NodeDetail r={selected} adapter={selectedAdapter} onClose={() => setSelected(null)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
