import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useHealth } from '../context/HealthContext';
import type { ScanRun } from '../lib/types';
import { getJSON, fmtDate, fmtMs } from '../lib/api';
import StatCounter from '../components/StatCounter';
import { ErrorNote, SectionTag, Spinner } from '../components/ui';

export default function Status() {
  const { health, loading, error, refresh } = useHealth();
  const [runs, setRuns] = useState<ScanRun[] | null>(null);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadRuns = () => {
    getJSON<ScanRun[]>('/api/scans')
      .then((r) => { setRuns(r); setRunsError(null); })
      .catch((e) => setRunsError(e instanceof Error ? e.message : 'Failed to load runs'));
  };
  useEffect(() => {
    loadRuns();
    const t = setInterval(() => { refresh(); loadRuns(); }, 30000);
    return () => clearInterval(t);
  }, [refresh]);

  const doRefresh = async () => {
    setRefreshing(true);
    await refresh();
    loadRuns();
    setRefreshing(false);
  };

  const operational = !!health && health.ok && health.db;
  const avgSeconds = health && health.avg_scan_ms != null ? health.avg_scan_ms / 1000 : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <SectionTag tone="inf">Status page</SectionTag>
          <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Platform status</h1>
          <p className="mt-2 text-mute">Live values from <span className="font-mono text-inf">/api/health</span> — the same source that drives the landing counters.</p>
        </div>
        <button onClick={doRefresh} disabled={refreshing} className="inline-flex items-center gap-2 rounded-md border border-line2 px-4 py-2 text-sm text-fog hover:text-bright disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className={`panel mt-8 flex items-center gap-3 rounded-xl p-5 ${operational ? 'border-neon/30' : 'border-danger/40'}`}>
        {operational ? <CheckCircle2 className="h-6 w-6 text-neon" /> : <AlertTriangle className="h-6 w-6 text-danger" />}
        <div>
          <p className={`font-display text-lg font-semibold ${operational ? 'text-neon' : 'text-danger'}`}>
            {loading ? 'Checking systems…' : operational ? 'All systems operational' : 'Degraded — database or API unreachable'}
          </p>
          <p className="font-mono text-xs text-mute">
            {health ? `version ${health.version} · checked ${fmtDate(health.checked_at)} · API latency ${fmtMs(health.latency_ms ?? null)}` : error || 'Waiting for first health response…'}
          </p>
        </div>
      </div>

      {error && <div className="mt-4"><ErrorNote message={error} onRetry={doRefresh} /></div>}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="panel rounded-xl p-5">
          <p className="font-display text-3xl font-bold text-neon"><StatCounter stat="status-adapters" value={health ? health.adapters : 0} /></p>
          <p className="mono-label mt-2 text-fog">Adapters online</p>
        </div>
        <div className="panel rounded-xl p-5">
          <p className="font-display text-3xl font-bold text-inf"><StatCounter stat="status-scans" value={health ? health.scans_today : 0} /></p>
          <p className="mono-label mt-2 text-fog">Scans today</p>
        </div>
        <div className="panel rounded-xl p-5">
          <p className="font-display text-3xl font-bold text-bright"><StatCounter stat="status-avg" value={avgSeconds} suffix={avgSeconds != null ? 's' : ''} decimals={1} /></p>
          <p className="mono-label mt-2 text-fog">Avg scan time</p>
        </div>
        <div className="panel rounded-xl p-5">
          <p className="font-display text-3xl font-bold text-neon"><StatCounter stat="status-uptime" value={health ? health.uptime_pct : 0} suffix="%" /></p>
          <p className="mono-label mt-2 text-fog">Uptime</p>
        </div>
      </div>

      <h2 className="mt-12 font-display text-2xl font-bold text-bright">Recent scan runs</h2>
      <p className="mt-1 text-sm text-mute">Uptime is the share of runs that did not end in an engine error; user cancellations do not count against it.</p>
      {runsError ? (
        <div className="mt-4"><ErrorNote message={runsError} onRetry={loadRuns} /></div>
      ) : !runs ? (
        <Spinner label="Loading runs" />
      ) : runs.length === 0 ? (
        <p className="panel mt-4 rounded-xl p-8 text-center text-sm text-mute">No scans recorded yet. The first consented run will appear here.</p>
      ) : (
        <div className="panel mt-4 overflow-x-auto rounded-xl">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 font-mono text-[11px] uppercase tracking-wider text-mute">
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Identity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">E / N / U</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {runs.slice(0, 12).map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs text-mute">{fmtDate(r.started_at)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-fog">{r.identity_masked}</td>
                  <td className="px-4 py-3">
                    <span className={`font-mono text-[11px] uppercase ${r.status === 'completed' ? 'text-neon' : r.status === 'error' ? 'text-danger' : 'text-warn'}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-mute">{fmtMs(r.duration_ms)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-fog">{r.exists_count} / {r.not_found_count} / {r.unknown_count}</td>
                  <td className="px-4 py-3"><Link to={`/scan/${r.id}`} className="text-xs text-inf hover:underline">Report</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
