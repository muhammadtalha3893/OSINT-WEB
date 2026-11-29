import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldOff, ExternalLink, CheckCircle2 } from 'lucide-react';
import type { Adapter, OptOutRequest } from '../lib/types';
import { fmtDate, getJSON, postJSON, requesterId } from '../lib/api';
import { CategoryChip, ErrorNote, SectionTag, Spinner } from '../components/ui';

export default function OptOut() {
  const rid = requesterId();
  const [adapters, setAdapters] = useState<Adapter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [stats, setStats] = useState<{ total_logged: number; mine: OptOutRequest[] } | null>(null);

  const [site, setSite] = useState('');
  const [contact, setContact] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<OptOutRequest | null>(null);

  const load = () => {
    setError(null);
    getJSON<Adapter[]>('/api/adapters')
      .then(setAdapters)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load registry'));
    getJSON<{ total_logged: number; mine: OptOutRequest[] }>(`/api/opt-outs?requester=${encodeURIComponent(rid)}`)
      .then(setStats)
      .catch(() => setStats(null));
  };
  useEffect(load, []);

  const categories = useMemo(() => (adapters ? Array.from(new Set(adapters.map((a) => a.category))).sort() : []), [adapters]);
  const filtered = useMemo(() => {
    if (!adapters) return [];
    return adapters.filter((a) => {
      if (!a.opt_out_url) return false;
      if (category !== 'ALL' && a.category !== category) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!a.site.toLowerCase().includes(q) && !a.domain.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [adapters, category, search]);

  const submit = async () => {
    setFormError(null);
    if (!site.trim()) { setFormError('Choose or enter the site you want removed from.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.trim())) { setFormError('Enter a valid contact email.'); return; }
    if (reason.trim().length < 10) { setFormError('Describe the request in at least 10 characters.'); return; }
    setSaving(true);
    try {
      const match = adapters?.find((a) => a.site.toLowerCase() === site.trim().toLowerCase());
      const row = await postJSON<OptOutRequest>('/api/opt-outs', {
        site: site.trim(),
        domain: match?.domain || null,
        contact: contact.trim(),
        reason: reason.trim(),
        requester: rid,
      });
      setSaved(row);
      setSite(''); setContact(''); setReason('');
      const fresh = await getJSON<{ total_logged: number; mine: OptOutRequest[] }>(`/api/opt-outs?requester=${encodeURIComponent(rid)}`);
      setStats(fresh);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Failed to log request');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionTag>Trust</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Site Opt-Out Registry</h1>
      <p className="mt-2 max-w-3xl text-mute">
        Every registered site, with its own direct account-deletion or privacy channel. OSINT-WEB links you to the platform's controls — we never log into accounts or act on them for you. {stats ? `${stats.total_logged} removal-assistance requests logged to date.` : ''}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sites…"
              className="w-full rounded border border-line bg-ink px-3 py-2 text-sm text-fog outline-none placeholder:text-mute/60 focus:border-inf/50 sm:w-56"
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-line bg-ink px-3 py-2 font-mono text-xs uppercase tracking-wider text-fog outline-none focus:border-inf/50">
              <option value="ALL">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <span className="ml-auto self-center font-mono text-xs text-mute">{filtered.length} sites</span>
          </div>

          {error ? (
            <ErrorNote message={error} onRetry={load} />
          ) : !adapters ? (
            <Spinner label="Loading opt-out registry" />
          ) : (
            <div className="panel max-h-[640px] divide-y divide-line/40 overflow-y-auto rounded-xl">
              {filtered.map((a) => (
                <div key={a.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-bright">{a.site} <span className="ml-1 font-mono text-[11px] font-normal text-mute">{a.domain}</span></p>
                    </div>
                    <div className="flex items-center gap-2">
                      <CategoryChip category={a.category} />
                      <a href={a.opt_out_url!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded border border-inf/30 bg-inf/5 px-2.5 py-1 text-xs text-inf hover:bg-inf/10">
                        <ShieldOff className="h-3 w-3" /> Opt-out <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  {a.opt_out_note && <p className="mt-1.5 text-xs leading-relaxed text-mute">{a.opt_out_note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="panel rounded-xl p-5">
            <h2 className="font-display text-lg font-semibold text-bright">Log a removal request</h2>
            <p className="mt-1 text-xs leading-relaxed text-mute">We record your request and surface the site's direct channel. This deployment does not send email on your behalf — use the linked controls to complete removal.</p>
            {saved ? (
              <div className="mt-4 rounded border border-neon/30 bg-neon/5 p-4 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-neon" />
                <p className="mt-2 text-sm font-semibold text-neon">Request #{saved.id} logged</p>
                <p className="mt-1 text-xs text-mute">{saved.site} · {fmtDate(saved.created_at)}</p>
                <button onClick={() => setSaved(null)} className="mt-3 rounded border border-line px-3 py-1.5 text-xs text-fog">Log another</button>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="mono-label text-mute">Site</span>
                  <input list="optout-sites" value={site} onChange={(e) => setSite(e.target.value)} placeholder="Start typing a site…" className="rounded border border-line bg-ink px-3 py-2.5 text-sm text-fog outline-none focus:border-neon/50" />
                  <datalist id="optout-sites">
                    {(adapters || []).map((a) => <option key={a.id} value={a.site} />)}
                  </datalist>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="mono-label text-mute">Your contact email</span>
                  <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="name@gmail.com" className="rounded border border-line bg-ink px-3 py-2.5 text-sm text-fog outline-none focus:border-neon/50" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="mono-label text-mute">What should be removed?</span>
                  <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="e.g. An old account under my username should be deleted…" className="rounded border border-line bg-ink px-3 py-2.5 text-sm text-fog outline-none focus:border-neon/50" />
                </label>
                {formError && <p className="text-sm text-danger">{formError}</p>}
                <button onClick={submit} disabled={saving} className="btn-neon rounded-md px-4 py-2.5 font-display text-sm font-semibold">{saving ? 'Logging…' : 'Log request'}</button>
              </div>
            )}
          </div>

          {stats && stats.mine.length > 0 && (
            <div className="panel rounded-xl p-5">
              <h3 className="mono-label text-mute">Your logged requests</h3>
              <ul className="mt-3 space-y-2">
                {stats.mine.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 rounded border border-line bg-ink/50 px-3 py-2 text-xs">
                    <span className="truncate text-fog">#{r.id} · {r.site}</span>
                    <span className="shrink-0 font-mono uppercase text-warn">{r.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="panel rounded-xl border-inf/25 p-5">
            <h3 className="font-display text-sm font-semibold text-inf">For site operators</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-mute">Want your site delisted from the adapter registry or your probe method corrected? Send a verified request via <Link to="/contact" className="text-inf underline-offset-2 hover:underline">contact</Link> with topic “Adapter removal request”.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
