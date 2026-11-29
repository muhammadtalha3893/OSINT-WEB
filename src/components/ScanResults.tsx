import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileJson, BellPlus, ShieldCheck, ExternalLink, ListChecks, Share2, X, CheckCircle2 } from 'lucide-react';
import type { Adapter, ScanResult, ScanRun, Verdict } from '../lib/types';
import { CONSENT_VERSION, exportCSV, exportJSON, fmtDate, fmtMs, getJSON, postJSON, reasonLabel, requesterId } from '../lib/api';
import { CategoryChip, ErrorNote, VerdictBadge } from './ui';
import IdentityMap from './IdentityMap';

type Tab = 'triage' | 'map';
type Filter = 'ALL' | Verdict;

export default function ScanResults({ run, results }: { run: ScanRun; results: ScanResult[] }) {
  const [tab, setTab] = useState<Tab>('triage');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [adapters, setAdapters] = useState<Map<number, Adapter>>(new Map());
  const [monitorOpen, setMonitorOpen] = useState(false);
  const [monLabel, setMonLabel] = useState('');
  const [monFreq, setMonFreq] = useState('manual');
  const [monConsent, setMonConsent] = useState(false);
  const [monState, setMonState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [monError, setMonError] = useState('');

  useEffect(() => {
    let alive = true;
    getJSON<Adapter[]>('/api/adapters')
      .then((list) => { if (alive) setAdapters(new Map(list.map((a) => [a.id, a]))); })
      .catch(() => { /* opt-out links degrade gracefully */ });
    return () => { alive = false; };
  }, []);

  const categories = useMemo(() => Array.from(new Set(results.map((r) => r.category))).sort(), [results]);
  const counts = useMemo(() => ({
    EXISTS: results.filter((r) => r.verdict === 'EXISTS').length,
    NOT_FOUND: results.filter((r) => r.verdict === 'NOT_FOUND').length,
    UNKNOWN: results.filter((r) => r.verdict === 'UNKNOWN').length,
  }), [results]);

  const filtered = useMemo(() => results.filter((r) => {
    if (filter !== 'ALL' && r.verdict !== filter) return false;
    if (category !== 'ALL' && r.category !== category) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!r.site.toLowerCase().includes(q) && !r.domain.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [results, filter, category, search]);

  const createMonitor = async () => {
    if (!monConsent) { setMonError('Confirm consent to store this monitor.'); return; }
    setMonState('saving');
    setMonError('');
    try {
      await postJSON('/api/monitors', {
        from_run: run.id,
        label: monLabel.trim() || null,
        frequency: monFreq,
        consent: true,
        consent_version: CONSENT_VERSION,
        requester: requesterId(),
      });
      setMonState('done');
    } catch (e) {
      setMonState('error');
      setMonError(e instanceof Error ? e.message : 'Failed to create monitor');
    }
  };

  const filterBtn = (f: Filter, label: string, count: number, cls: string) => (
    <button
      onClick={() => setFilter(f)}
      className={`rounded border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${filter === f ? cls : 'border-line text-mute hover:text-fog'}`}
    >
      {label} <span className="opacity-70">{count}</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Summary + actions */}
      <div className="panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mono-label text-mute">Scan report</p>
            <h2 className="mt-1 truncate font-display text-2xl font-bold text-bright">{run.identity_masked}</h2>
            <p className="mt-1 font-mono text-xs text-mute">
              {run.identity_type} · {(run.mode || 'full').toUpperCase()} mode · {run.status.toUpperCase()} · {fmtMs(run.duration_ms)} · {fmtDate(run.started_at)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => exportJSON(run, results)} disabled={!results.length} className="inline-flex items-center gap-2 rounded border border-inf/40 bg-inf/5 px-3 py-2 text-sm text-inf transition hover:bg-inf/10 disabled:opacity-40">
              <FileJson className="h-4 w-4" /> JSON
            </button>
            <button onClick={() => exportCSV(run, results)} disabled={!results.length} className="inline-flex items-center gap-2 rounded border border-inf/40 bg-inf/5 px-3 py-2 text-sm text-inf transition hover:bg-inf/10 disabled:opacity-40">
              <Download className="h-4 w-4" /> CSV
            </button>
            <button onClick={() => { setMonitorOpen(true); setMonState('idle'); setMonConsent(false); setMonLabel(''); }} className="inline-flex items-center gap-2 rounded border border-neon/40 bg-neon/5 px-3 py-2 text-sm text-neon transition hover:bg-neon/10">
              <BellPlus className="h-4 w-4" /> Monitor
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:max-w-md">
          <div className="rounded-lg border border-neon/30 bg-neon/5 p-3 text-center">
            <p className="font-display text-2xl font-bold text-neon">{counts.EXISTS}</p>
            <p className="mono-label mt-1 text-neon/80">Exists</p>
          </div>
          <div className="rounded-lg border border-line2 bg-panel2 p-3 text-center">
            <p className="font-display text-2xl font-bold text-fog">{counts.NOT_FOUND}</p>
            <p className="mono-label mt-1 text-mute">Not found</p>
          </div>
          <div className="rounded-lg border border-warn/30 bg-warn/5 p-3 text-center">
            <p className="font-display text-2xl font-bold text-warn">{counts.UNKNOWN}</p>
            <p className="mono-label mt-1 text-warn/80">Unknown</p>
          </div>
        </div>

        {run.status === 'aborted' && <p className="mt-3 text-sm text-warn">Scan was cancelled — partial results below are real probes completed before cancellation.</p>}
        {run.status === 'error' && run.error && <div className="mt-3"><ErrorNote message={`Scan engine error: ${run.error}`} /></div>}
      </div>

      {/* Audit block */}
      <div className="panel rounded-xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-neon" />
          <h3 className="mono-label text-neon">Audit trail — who / what / when / consent</h3>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded border border-line bg-ink/50 p-3">
            <dt className="mono-label text-mute">Who</dt>
            <dd className="mt-1 break-all font-mono text-xs text-fog">{run.requester.slice(0, 13)}…{run.requester === requesterId() ? ' (this browser)' : ''}</dd>
          </div>
          <div className="rounded border border-line bg-ink/50 p-3">
            <dt className="mono-label text-mute">What</dt>
            <dd className="mt-1 font-mono text-xs text-fog">{run.identity_type} · {run.identity_masked}</dd>
          </div>
          <div className="rounded border border-line bg-ink/50 p-3">
            <dt className="mono-label text-mute">When</dt>
            <dd className="mt-1 font-mono text-xs text-fog">{fmtDate(run.consent_at)}</dd>
          </div>
          <div className="rounded border border-neon/25 bg-neon/5 p-3">
            <dt className="mono-label text-neon/80">Consent</dt>
            <dd className="mt-1 font-mono text-xs text-neon">✓ granted · {run.consent_version}</dd>
          </div>
        </dl>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab('triage')} className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 font-display text-sm font-semibold transition ${tab === 'triage' ? 'bg-neon/10 text-neon ring-1 ring-neon/40' : 'panel text-fog hover:text-bright'}`}>
          <ListChecks className="h-4 w-4" /> Triage
        </button>
        <button onClick={() => setTab('map')} className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 font-display text-sm font-semibold transition ${tab === 'map' ? 'bg-neon/10 text-neon ring-1 ring-neon/40' : 'panel text-fog hover:text-bright'}`}>
          <Share2 className="h-4 w-4" /> Identity map
        </button>
      </div>

      {tab === 'map' ? (
        <IdentityMap results={results} run={run} adapters={adapters} />
      ) : (
        <div className="panel overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center gap-2 border-b border-line/70 p-3">
            {filterBtn('ALL', 'All', results.length, 'border-bright/40 text-bright')}
            {filterBtn('EXISTS', 'Exists', counts.EXISTS, 'border-neon/50 text-neon')}
            {filterBtn('UNKNOWN', 'Unknown', counts.UNKNOWN, 'border-warn/50 text-warn')}
            {filterBtn('NOT_FOUND', 'Cleared', counts.NOT_FOUND, 'border-line2 text-fog')}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded border border-line bg-ink px-2 py-1.5 font-mono text-[11px] uppercase tracking-wider text-fog outline-none focus:border-inf/50"
            >
              <option value="ALL">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter sites…"
              className="min-w-0 flex-1 rounded border border-line bg-ink px-3 py-1.5 text-sm text-fog outline-none placeholder:text-mute/60 focus:border-inf/50 sm:max-w-48"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-mute">No results match these filters.</p>
          ) : (
            <ul className="max-h-[560px] divide-y divide-line/50 overflow-y-auto">
              {filtered.map((r) => (
                <li key={r.id ?? `${r.adapter_id}:${r.pivot_handle || 'd'}`} className="row-in flex items-start gap-3 p-3.5">
                  <div className="w-[92px] shrink-0 pt-0.5"><VerdictBadge verdict={r.verdict} small /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-display text-sm font-semibold text-bright">{r.site}</span>
                      <span className="truncate font-mono text-[11px] text-mute">{r.domain}</span>
                      <CategoryChip category={r.category} />
                      {r.confidence === 'derived' && (
                        <span data-confidence="derived" className="inline-flex items-center rounded border border-inf/40 bg-inf/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-inf">derived</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-mute">{r.confidence === 'derived' && r.pivot_handle ? `email pivot → handle “${r.pivot_handle}” · ` : ''}{reasonLabel(r.reason)}{r.http_status != null ? ` · HTTP ${r.http_status}` : ''}{r.latency_ms != null ? ` · ${fmtMs(r.latency_ms)}` : ''}</p>
                  </div>
                  {r.evidence_url && (
                    <a href={r.evidence_url} target="_blank" rel="noopener noreferrer" aria-label={`Open evidence for ${r.site}`} className="shrink-0 rounded border border-line p-1.5 text-mute transition hover:border-inf/40 hover:text-inf">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-line/70 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-mute">
            {filtered.length} of {results.length} probes shown · UNKNOWN is honest — never a faked EXISTS
          </p>
        </div>
      )}

      <p className="text-center text-xs text-mute">
        Need this footprint smaller? Every discovery links to the site's own deletion path — start at the{' '}
        <Link to="/opt-out" className="text-inf underline-offset-2 hover:underline">Site Opt-Out Registry</Link>.
      </p>

      {/* Monitor modal */}
      {monitorOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={() => setMonitorOpen(false)}>
          <div className="panel w-full max-w-md rounded-t-2xl p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            {monState === 'done' ? (
              <div className="text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-neon" />
                <h3 className="mt-3 font-display text-xl font-bold text-bright">Monitor saved</h3>
                <p className="mt-2 text-sm text-mute">This identity is on your watchlist. Re-scans always re-confirm consent. Manage it from the Audit page.</p>
                <div className="mt-5 flex justify-center gap-2">
                  <Link to="/audit" className="btn-neon rounded-md px-4 py-2 font-display text-sm font-semibold">Open watchlist</Link>
                  <button onClick={() => setMonitorOpen(false)} className="rounded-md border border-line px-4 py-2 text-sm text-fog">Close</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-xl font-bold text-bright">Monitor {run.identity_masked}</h3>
                    <p className="mt-1 text-sm text-mute">Store this identity for repeat audits. Nothing is scanned automatically without a fresh consent gate.</p>
                  </div>
                  <button onClick={() => setMonitorOpen(false)} aria-label="Close" className="rounded border border-line p-1.5 text-mute hover:text-bright"><X className="h-4 w-4" /></button>
                </div>
                <div className="mt-4 flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="mono-label text-mute">Label (optional)</span>
                    <input value={monLabel} onChange={(e) => setMonLabel(e.target.value)} placeholder="e.g. personal footprint" className="rounded border border-line bg-ink px-3 py-2.5 text-sm text-fog outline-none focus:border-neon/50" />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="mono-label text-mute">Review cadence</span>
                    <select value={monFreq} onChange={(e) => setMonFreq(e.target.value)} className="rounded border border-line bg-ink px-3 py-2.5 text-sm text-fog outline-none focus:border-neon/50">
                      <option value="manual">Manual — when I choose</option>
                      <option value="weekly">Weekly reminder</option>
                      <option value="monthly">Monthly reminder</option>
                    </select>
                  </label>
                  <label className="flex items-start gap-2.5 rounded border border-line bg-ink/60 p-3 text-sm text-fog">
                    <input type="checkbox" checked={monConsent} onChange={(e) => setMonConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#00FF88]" />
                    <span>I authorize storing this identity for re-scan reminders. Every re-scan re-confirms consent.</span>
                  </label>
                  {monError && <p className="text-sm text-danger">{monError}</p>}
                  <button onClick={createMonitor} disabled={monState === 'saving'} className="btn-neon rounded-md px-4 py-2.5 font-display text-sm font-semibold">
                    {monState === 'saving' ? 'Saving…' : 'Save monitor'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
