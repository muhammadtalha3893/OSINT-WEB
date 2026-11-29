import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellPlus, Trash2, RotateCcw, ShieldCheck } from 'lucide-react';
import type { Monitor, ScanRun } from '../lib/types';
import { deleteJSON, fmtDate, fmtMs, getJSON, requesterId } from '../lib/api';
import { EmptyState, ErrorNote, SectionTag, Spinner } from '../components/ui';

export default function Audit() {
  const rid = requesterId();
  const [runs, setRuns] = useState<ScanRun[] | null>(null);
  const [monitors, setMonitors] = useState<Monitor[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [monError, setMonError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const load = () => {
    setError(null);
    getJSON<ScanRun[]>('/api/scans')
      .then(setRuns)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load audit log'));
    getJSON<Monitor[]>(`/api/monitors?requester=${encodeURIComponent(rid)}`)
      .then(setMonitors)
      .catch((e) => setMonError(e instanceof Error ? e.message : 'Failed to load watchlist'));
  };
  useEffect(load, []);

  const removeMonitor = async (id: number) => {
    setDeleting(id);
    try {
      await deleteJSON('/api/monitors', { id, requester: rid });
      const fresh = await getJSON<Monitor[]>(`/api/monitors?requester=${encodeURIComponent(rid)}`);
      setMonitors(fresh);
    } catch (e) {
      setMonError(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionTag>Accountability</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Audit trail & watchlist</h1>
      <p className="mt-2 max-w-2xl text-mute">Every scan records who requested it, what was scanned (masked), when consent was granted, and which consent version. Your watchlist lives in this browser's requester scope.</p>

      <h2 className="mt-10 font-display text-2xl font-bold text-bright">Scan audit log</h2>
      {error ? (
        <div className="mt-4"><ErrorNote message={error} onRetry={load} /></div>
      ) : !runs ? (
        <Spinner label="Loading audit log" />
      ) : runs.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No scans yet" note="Run your first consented scan and its full audit record will appear here." action={<Link to="/scan" className="btn-neon rounded-md px-5 py-2.5 font-display text-sm font-semibold">Start a scan</Link>} />
        </div>
      ) : (
        <div className="panel mt-4 overflow-x-auto rounded-xl">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 font-mono text-[11px] uppercase tracking-wider text-mute">
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">What</th>
                <th className="px-4 py-3">Consent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {runs.map((r) => (
                <tr key={r.id} className="transition hover:bg-panel2/60">
                  <td className="px-4 py-3 font-mono text-xs text-mute">{fmtDate(r.started_at)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-fog">{r.requester.slice(0, 8)}…{r.requester === rid && <span className="ml-1 text-neon">(you)</span>}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-fog">{r.identity_masked}</span>
                    <span className="ml-1.5 font-mono text-[10px] uppercase text-mute">{r.identity_type}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-neon"><ShieldCheck className="h-3 w-3" /> {r.consent_version}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`font-mono text-[11px] uppercase ${r.status === 'completed' ? 'text-neon' : r.status === 'error' ? 'text-danger' : 'text-warn'}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-mute">{fmtMs(r.duration_ms)}</td>
                  <td className="px-4 py-3"><Link to={`/scan/${r.id}`} className="text-xs text-inf hover:underline">Report</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-12 flex items-center gap-2 font-display text-2xl font-bold text-bright">
        <BellPlus className="h-5 w-5 text-neon" /> Your watchlist
      </h2>
      <p className="mt-1 text-sm text-mute">Consent-backed monitors. Re-scans prefill the identity but always pass through a fresh consent gate.</p>
      {monError && <div className="mt-4"><ErrorNote message={monError} onRetry={load} /></div>}
      {!monitors ? (
        <Spinner label="Loading watchlist" />
      ) : monitors.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="Nothing on watch" note="Open any scan report and press Monitor to keep an identity on your consent-backed watchlist." />
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {monitors.map((m) => (
            <div key={m.id} className="panel rounded-xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-display font-semibold text-bright">{m.label || m.identity_masked}</p>
                  <p className="truncate font-mono text-xs text-mute">{m.identity_masked} · {m.identity_type}</p>
                </div>
                <span className="mono-label shrink-0 rounded border border-inf/30 bg-inf/5 px-2 py-1 text-inf">{m.frequency}</span>
              </div>
              <p className="mt-3 font-mono text-[11px] text-mute">added {fmtDate(m.created_at)}</p>
              <p className="mt-1 flex items-center gap-1 font-mono text-[11px] text-neon"><ShieldCheck className="h-3 w-3" /> consent {m.consent_version}</p>
              <div className="mt-4 flex gap-2">
                <Link to={`/scan?monitor=${m.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-neon/40 bg-neon/5 px-3 py-2 text-xs font-semibold text-neon hover:bg-neon/10">
                  <RotateCcw className="h-3.5 w-3.5" /> Re-scan
                </Link>
                {m.last_run_id && (
                  <Link to={`/scan/${m.last_run_id}`} className="inline-flex items-center justify-center rounded border border-line px-3 py-2 text-xs text-fog hover:text-bright">Last report</Link>
                )}
                <button onClick={() => removeMonitor(m.id)} disabled={deleting === m.id} aria-label="Delete monitor" className="inline-flex items-center justify-center rounded border border-danger/40 px-3 py-2 text-danger hover:bg-danger/10 disabled:opacity-50">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
