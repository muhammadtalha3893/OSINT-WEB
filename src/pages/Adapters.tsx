import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldOff, RefreshCw } from 'lucide-react';
import type { Adapter } from '../lib/types';
import { getJSON, fmtDate } from '../lib/api';
import { useHealth } from '../context/HealthContext';
import { CategoryChip, ErrorNote, SectionTag, Spinner, VerdictBadge } from '../components/ui';

const METHOD_LABELS: Record<string, string> = {
  'http-status': 'Status probe',
  'subdomain': 'Subdomain probe',
  'hash-lookup': 'Hash lookup',
  'none': 'No public surface',
};

function methodLabel(a: Adapter): string {
  if (a.method === 'none') return 'No public surface';
  if (a.detection === 'json') return 'JSON signal';
  if (a.detection === 'body_absent' || a.detection === 'body_present') return 'Body marker';
  if (a.detection === 'redirect') return 'Redirect probe';
  return METHOD_LABELS[a.method] || a.method;
}

function verifClass(status?: string): string {
  if (status === 'verified') return 'text-neon';
  if (status === 'verified_unknown' || status === 'verified_absent_fixture') return 'text-inf';
  if (status === 'failed') return 'text-danger';
  if (status === 'no_public_surface') return 'text-mute';
  return 'text-warn';
}

export default function Adapters() {
  const { health } = useHealth();
  const [adapters, setAdapters] = useState<Adapter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [support, setSupport] = useState<'all' | 'username' | 'email' | 'phone'>('all');

  const load = () => {
    setError(null);
    setAdapters(null);
    getJSON<Adapter[]>('/api/adapters')
      .then(setAdapters)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load registry'));
  };
  useEffect(load, []);

  const categories = useMemo(() => (adapters ? Array.from(new Set(adapters.map((a) => a.category))).sort() : []), [adapters]);
  const filtered = useMemo(() => {
    if (!adapters) return [];
    return adapters.filter((a) => {
      if (category !== 'ALL' && a.category !== category) return false;
      if (support === 'username' && !a.supports_username) return false;
      if (support === 'email' && !a.supports_email) return false;
      if (support === 'phone' && !a.supports_phone) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!a.site.toLowerCase().includes(q) && !a.domain.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [adapters, category, support, search]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <SectionTag tone="inf">Adapter status</SectionTag>
          <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Site adapter registry</h1>
          <p className="mt-2 max-w-2xl text-mute">
            {health ? `${health.adapters} adapters online` : 'Syncing registry…'} — every entry is a real site with its probe method, supported identity types, and its own opt-out path. “Last verdict” is the latest real scan result, never a simulated status.
          </p>
        </div>
        <button onClick={load} className="inline-flex items-center gap-2 rounded-md border border-line2 px-4 py-2 text-sm text-fog hover:text-bright">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {error ? (
        <ErrorNote message={error} onRetry={load} />
      ) : !adapters ? (
        <Spinner label="Loading registry" />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sites or domains…"
              className="w-full rounded border border-line bg-ink px-3 py-2 text-sm text-fog outline-none placeholder:text-mute/60 focus:border-inf/50 sm:w-64"
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-line bg-ink px-3 py-2 font-mono text-xs uppercase tracking-wider text-fog outline-none focus:border-inf/50">
              <option value="ALL">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={support} onChange={(e) => setSupport(e.target.value as typeof support)} className="rounded border border-line bg-ink px-3 py-2 font-mono text-xs uppercase tracking-wider text-fog outline-none focus:border-inf/50">
              <option value="all">All identity types</option>
              <option value="username">Username surfaces</option>
              <option value="email">Email surfaces</option>
              <option value="phone">Phone surfaces</option>
            </select>
            <span className="ml-auto font-mono text-xs text-mute">{filtered.length} shown</span>
          </div>

          {/* Desktop table */}
          <div className="panel hidden overflow-hidden rounded-xl md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line/70 font-mono text-[11px] uppercase tracking-wider text-mute">
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Surfaces</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Last verdict</th>
                  <th className="px-4 py-3">Opt-out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {filtered.map((a) => (
                  <tr key={a.id} className="transition hover:bg-panel2/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-bright">{a.site}</p>
                      <p className="font-mono text-[11px] text-mute">{a.domain}</p>
                    </td>
                    <td className="px-4 py-3"><CategoryChip category={a.category} /></td>
                    <td className="px-4 py-3">
                      <span className="flex gap-1 font-mono text-[10px]">
                        {a.supports_username && <span className="rounded border border-neon/30 bg-neon/5 px-1.5 py-0.5 text-neon">U</span>}
                        {a.supports_email && <span className="rounded border border-inf/30 bg-inf/5 px-1.5 py-0.5 text-inf">E</span>}
                        {a.supports_phone && <span className="rounded border border-warn/30 bg-warn/5 px-1.5 py-0.5 text-warn">P</span>}
                        {!a.supports_username && !a.supports_email && !a.supports_phone && <span className="text-mute">—</span>}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-mute">{methodLabel(a)}{a.reliability === 'low' && <span className="ml-1.5 font-mono text-[10px] text-warn/80">low-conf</span>}</td>
                    <td className="px-4 py-3">
                      <span data-verification={a.verification_status || 'unverified'} className={`font-mono text-[11px] ${verifClass(a.verification_status)}`}>{a.verification_status || 'unverified'}</span>
                      <p className="mt-1 font-mono text-[10px] text-mute">Tier {a.tier || 'A'} · {a.enabled ? 'enabled' : 'disabled'}{a.browser_fallback ? ' · js-fallback' : ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      {a.last_verdict ? (
                        <div>
                          <VerdictBadge verdict={a.last_verdict} small />
                          <p className="mt-1 font-mono text-[10px] text-mute">{fmtDate(a.last_checked_at)}</p>
                        </div>
                      ) : (
                        <span className="font-mono text-[11px] uppercase text-mute">Untested</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {a.opt_out_url && (
                        <a href={a.opt_out_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-inf hover:underline">
                          <ShieldOff className="h-3.5 w-3.5" /> Opt-out
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((a) => (
              <div key={a.id} className="panel rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display font-semibold text-bright">{a.site}</p>
                    <p className="truncate font-mono text-[11px] text-mute">{a.domain}</p>
                  </div>
                  <CategoryChip category={a.category} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-mute">
                  <span>{methodLabel(a)}</span>
                  <span className="text-mute/50">·</span>
                  <span className="font-mono text-[10px]">
                    {a.supports_username && <span className="mr-1 rounded border border-neon/30 px-1 text-neon">U</span>}
                    {a.supports_email && <span className="mr-1 rounded border border-inf/30 px-1 text-inf">E</span>}
                    {a.supports_phone && <span className="mr-1 rounded border border-warn/30 px-1 text-warn">P</span>}
                  </span>
                  {a.last_verdict ? <VerdictBadge verdict={a.last_verdict} small /> : <span className="font-mono uppercase">Untested</span>}
                  <span className={`font-mono text-[10px] ${verifClass(a.verification_status)}`}>{a.verification_status || 'unverified'} · {a.enabled ? 'on' : 'off'}</span>
                </div>
                {a.opt_out_url && (
                  <a href={a.opt_out_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs text-inf">
                    <ShieldOff className="h-3.5 w-3.5" /> Opt-out path
                  </a>
                )}
              </div>
            ))}
          </div>

          <p className="mt-6 text-center text-xs text-mute">
            Site operator? Request delisting or method changes via the <Link to="/opt-out" className="text-inf hover:underline">Site Opt-Out Registry</Link> or <Link to="/contact" className="text-inf hover:underline">contact us</Link>.
          </p>
        </>
      )}
    </div>
  );
}
