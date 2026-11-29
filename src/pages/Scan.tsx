import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AtSign, User, Phone, ShieldCheck, ArrowLeft, ArrowRight, Radio, StopCircle, CheckCircle2, Fingerprint } from 'lucide-react';
import type { IdentityType, ScanResult, ScanRun } from '../lib/types';
import { CONSENT_POINTS, CONSENT_VERSION, fmtMs, getJSON, postJSON, reasonLabel, requesterId, validateIdentity } from '../lib/api';
import { useHealth } from '../context/HealthContext';
import { ErrorNote, SectionTag, VerdictBadge, CategoryChip } from '../components/ui';
import ScanResults from '../components/ScanResults';

type Phase = 'identity' | 'consent' | 'scanning' | 'done' | 'error';

const TYPES: { type: IdentityType; label: string; icon: typeof User; placeholder: string; hint: string }[] = [
  { type: 'username', label: 'Username', icon: User, placeholder: 'e.g. sample_user_q7x9', hint: 'Public profile URL patterns across the verified registry. Quick scans Tier A surfaces; Full adds Tier B/C.' },
  { type: 'email', label: 'Email', icon: AtSign, placeholder: 'e.g. placeholder@example.com', hint: 'Hash-first keyless checks (Gravatar/Libravatar MD5 + SHA-256, Firefox Accounts) plus Keybase, GitHub public-email search and Duolingo. A pivot step derives candidate handles and probes the username registry — those rows are marked “derived”, never direct hits.' },
  { type: 'phone', label: 'Phone', icon: Phone, placeholder: 'e.g. +1 555 0100', hint: 'Your own number only. Format-normalized (+E.164 / 00 / national) and checked against public business & classified directories. Never sends SMS, OTP, or any message.' },
];

export default function Scan() {
  const [params] = useSearchParams();
  const [phase, setPhase] = useState<Phase>('identity');
  const [type, setType] = useState<IdentityType>('username');
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const [run, setRun] = useState<ScanRun | null>(null);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [total, setTotal] = useState(0);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [mode, setMode] = useState<'quick' | 'full'>('full');
  const { health } = useHealth();
  const coverage = health?.coverage ?? null;
  const [prefillNote, setPrefillNote] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);
  const runRef = useRef<ScanRun | null>(null);

  useEffect(() => {
    const monitorId = params.get('monitor');
    if (!monitorId) return;
    getJSON<{ identity_type: IdentityType; identity_value: string }>(`/api/monitors?id=${encodeURIComponent(monitorId)}&requester=${encodeURIComponent(requesterId())}`)
      .then((m) => {
        setType(m.identity_type);
        setValue(m.identity_value);
        setPrefillNote('Prefilled from your watchlist — consent must be re-confirmed for this scan.');
      })
      .catch(() => setPrefillNote('Could not load that monitor. Enter the identity manually.'));
  }, [params]);

  useEffect(() => () => { esRef.current?.close(); }, []);

  const activeType = TYPES.find((t) => t.type === type)!;

  const proceedToConsent = () => {
    const err = validateIdentity(type, value);
    setFieldError(err);
    if (!err) {
      setConsentChecked(false);
      setLaunchError(null);
      setPhase('consent');
      window.scrollTo(0, 0);
    }
  };

  const finalize = async (id: string) => {
    try {
      const report = await getJSON<{ run: ScanRun; results: ScanResult[] }>(`/api/scans?id=${encodeURIComponent(id)}`);
      setRun(report.run);
      runRef.current = report.run;
      setResults(report.results);
      setPhase('done');
    } catch {
      const r = runRef.current;
      if (r) {
        setRun({ ...r, status: 'aborted' });
        setPhase('done');
      } else {
        setStreamError('Could not load the scan report.');
        setPhase('error');
      }
    }
  };

  const launch = async () => {
    if (!consentChecked) {
      setLaunchError('You must confirm the consent statement before scanning.');
      return;
    }
    setLaunching(true);
    setLaunchError(null);
    try {
      const created = await postJSON<ScanRun>('/api/scans', {
        identity_type: type,
        identity_value: value.trim(),
        consent: true,
        consent_version: CONSENT_VERSION,
        requester: requesterId(),
        mode,
      });
      setRun(created);
      runRef.current = created;
      setResults([]);
      setTotal(0);
      setStreamError(null);
      setPhase('scanning');
      window.scrollTo(0, 0);

      const es = new EventSource(`/api/scan-stream?id=${encodeURIComponent(created.id)}`);
      esRef.current = es;
      es.addEventListener('meta', (ev) => {
        try {
          const meta = JSON.parse((ev as MessageEvent).data);
          setTotal(meta.total || 0);
        } catch { /* ignore */ }
      });
      es.addEventListener('result', (ev) => {
        try {
          const row = JSON.parse((ev as MessageEvent).data) as ScanResult;
          setResults((prev) => [row, ...prev]);
        } catch { /* ignore */ }
      });
      es.addEventListener('done', () => {
        es.close();
        esRef.current = null;
        finalize(created.id);
      });
      es.addEventListener('error', (ev) => {
        try {
          const body = JSON.parse((ev as MessageEvent).data);
          setStreamError(body.error || 'Scan engine error');
        } catch { /* transport error handled by onerror */ }
        es.close();
        esRef.current = null;
        finalize(created.id);
      });
      es.onerror = () => {
        es.close();
        esRef.current = null;
        finalize(created.id);
      };
    } catch (e) {
      setLaunchError(e instanceof Error ? e.message : 'Failed to start scan');
    } finally {
      setLaunching(false);
    }
  };

  const cancel = () => {
    esRef.current?.close();
    esRef.current = null;
    if (runRef.current) finalize(runRef.current.id);
  };

  const reset = () => {
    esRef.current?.close();
    esRef.current = null;
    setPhase('identity');
    setRun(null);
    runRef.current = null;
    setResults([]);
    setTotal(0);
    setConsentChecked(false);
    setStreamError(null);
    window.scrollTo(0, 0);
  };

  const liveCounts = {
    EXISTS: results.filter((r) => r.verdict === 'EXISTS').length,
    NOT_FOUND: results.filter((r) => r.verdict === 'NOT_FOUND').length,
    UNKNOWN: results.filter((r) => r.verdict === 'UNKNOWN').length,
  };
  const pct = total > 0 ? Math.min(100, Math.round((results.length / total) * 100)) : 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Step header */}
      <div className="mb-8 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
        {(['identity', 'consent', 'scanning', 'done'] as const).map((p, i) => {
          const order = ['identity', 'consent', 'scanning', 'done'];
          const active = order.indexOf(phase === 'error' ? 'scanning' : phase) >= i;
          return (
            <span key={p} className={`flex items-center gap-2 ${active ? 'text-neon' : 'text-mute/60'}`}>
              {i > 0 && <span className="text-mute/40">→</span>}
              {p === 'done' ? 'report' : p}
            </span>
          );
        })}
      </div>

      {phase === 'identity' && (
        <div className="flex flex-col gap-6">
          <div>
            <SectionTag>Step 1 · Identity</SectionTag>
            <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">What are we auditing?</h1>
            <p className="mt-2 max-w-2xl text-mute">One identifier per scan. It is validated here, masked in every view, and only ever checked against public surfaces.</p>
          </div>

          {prefillNote && <p className="rounded border border-inf/30 bg-inf/5 px-4 py-3 text-sm text-inf">{prefillNote}</p>}

          <div className="grid gap-2 sm:grid-cols-3">
            {TYPES.map((t) => {
              const Icon = t.icon;
              const active = type === t.type;
              return (
                <button
                  key={t.type}
                  onClick={() => { setType(t.type); setFieldError(null); }}
                  className={`panel flex items-center gap-3 rounded-xl p-4 text-left transition ${active ? 'border-neon/50 panel-glow' : 'hover:border-line2'}`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${active ? 'border-neon/50 bg-neon/10 text-neon' : 'border-line text-mute'}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-display font-semibold ${active ? 'text-neon' : 'text-bright'}`}>{t.label}</span>
                    <span className="block font-mono text-[11px] text-mute">{coverage ? `${coverage[t.type]} public surfaces` : 'counting surfaces…'}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="panel rounded-xl p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="mono-label text-mute">Scan mode</span>
              {(['quick', 'full'] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} className={`rounded border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${mode === m ? 'border-neon/50 bg-neon/10 text-neon' : 'border-line text-mute hover:text-fog'}`}>
                  {m === 'quick' ? 'Quick · Tier A' : 'Full · A+B+C'}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-2">
              <span className="mono-label text-mute">{activeType.label} to scan</span>
              <input
                value={value}
                onChange={(e) => { setValue(e.target.value); setFieldError(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') proceedToConsent(); }}
                placeholder={activeType.placeholder}
                autoFocus
                className={`w-full rounded-md border bg-ink px-4 py-3.5 font-mono text-base text-bright outline-none transition placeholder:text-mute/50 ${fieldError ? 'border-danger/60' : 'border-line focus:border-neon/60'}`}
              />
            </label>
            {fieldError && <p className="mt-2 text-sm text-danger">{fieldError}</p>}
            <p className="mt-3 text-sm leading-relaxed text-mute">{activeType.hint}</p>
            <button onClick={proceedToConsent} className="btn-neon mt-5 inline-flex items-center gap-2 rounded-md px-6 py-3 font-display text-base font-semibold">
              Continue to consent gate <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <p className="text-center text-xs text-mute">
            Scanning someone else's identifier without authorization violates our <Link to="/terms" className="text-inf hover:underline">Terms</Link> and the <Link to="/ethics" className="text-inf hover:underline">Ethics policy</Link>.
          </p>
        </div>
      )}

      {phase === 'consent' && (
        <div className="flex flex-col gap-6">
          <div>
            <SectionTag>Step 2 · Consent gate</SectionTag>
            <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">No consent, no scan.</h1>
            <p className="mt-2 max-w-2xl text-mute">
              About to scan <span className="font-mono text-inf">{type}</span> <span className="font-mono text-bright">{value.trim()}</span> against {coverage ? coverage[type] : 'the'} public surfaces. Read and confirm:
            </p>
          </div>

          <div className="panel rounded-xl p-6">
            <ul className="space-y-4">
              {CONSENT_POINTS.map((p, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-neon/40 bg-neon/5 font-mono text-[11px] text-neon">{i + 1}</span>
                  <p className="text-sm leading-relaxed text-fog">{p}</p>
                </li>
              ))}
            </ul>

            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-lg border border-neon/30 bg-neon/5 p-4">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => { setConsentChecked(e.target.checked); setLaunchError(null); }}
                className="mt-0.5 h-5 w-5 accent-[#00FF88]"
              />
              <span className="text-sm font-medium leading-relaxed text-bright">
                I confirm all four statements. Record consent <span className="font-mono text-neon">{CONSENT_VERSION}</span> with my requester reference and timestamp, then start the scan.
              </span>
            </label>

            {launchError && <div className="mt-4"><ErrorNote message={launchError} /></div>}

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => setPhase('identity')} className="inline-flex items-center gap-2 rounded-md border border-line2 px-5 py-3 font-display text-sm font-semibold text-fog hover:text-bright">
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                onClick={launch}
                disabled={!consentChecked || launching}
                className="btn-neon inline-flex items-center gap-2 rounded-md px-6 py-3 font-display text-base font-semibold"
              >
                <ShieldCheck className="h-5 w-5" />
                {launching ? 'Recording consent…' : 'I consent — start live scan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'scanning' && run && (
        <div className="flex flex-col gap-5">
          <div className="panel panel-glow rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="mono-label flex items-center gap-2 text-neon">
                  <Radio className="h-3.5 w-3.5 animate-pulse" /> Live scan · SSE stream
                </p>
                <h1 className="mt-2 truncate font-display text-2xl font-bold text-bright">{run.identity_masked}</h1>
                <p className="mt-1 font-mono text-xs text-mute">{run.identity_type} · consent {run.consent_version} · {results.length}/{total || '…'} probes</p>
              </div>
              <button onClick={cancel} className="inline-flex items-center gap-2 rounded-md border border-danger/40 px-4 py-2.5 text-sm text-danger transition hover:bg-danger/10">
                <StopCircle className="h-4 w-4" /> Cancel scan
              </button>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-panel2">
              <div className="h-full rounded-full bg-neon transition-all duration-300" style={{ width: `${pct}%`, boxShadow: '0 0 16px rgba(0,255,136,0.6)' }} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded border border-neon/30 bg-neon/5 p-2.5 text-center">
                <p className="font-display text-xl font-bold text-neon">{liveCounts.EXISTS}</p>
                <p className="mono-label text-neon/70">Exists</p>
              </div>
              <div className="rounded border border-line2 bg-panel2 p-2.5 text-center">
                <p className="font-display text-xl font-bold text-fog">{liveCounts.NOT_FOUND}</p>
                <p className="mono-label text-mute">Not found</p>
              </div>
              <div className="rounded border border-warn/30 bg-warn/5 p-2.5 text-center">
                <p className="font-display text-xl font-bold text-warn">{liveCounts.UNKNOWN}</p>
                <p className="mono-label text-warn/70">Unknown</p>
              </div>
            </div>
          </div>

          <div className="panel overflow-hidden rounded-xl">
            <div className="border-b border-line/70 px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-mute">
              Incoming results — newest first
            </div>
            {results.length === 0 ? (
              <div className="flex items-center gap-3 p-6 text-sm text-mute">
                <span className="pulse-dot h-2 w-2 rounded-full bg-neon" /> Opening probes against public surfaces…
              </div>
            ) : (
              <ul className="max-h-[420px] divide-y divide-line/40 overflow-y-auto">
                {results.map((r) => (
                  <li key={r.adapter_id} className="row-in flex items-center gap-3 px-4 py-2.5">
                    <div className="w-[92px] shrink-0"><VerdictBadge verdict={r.verdict} small /></div>
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-medium text-bright">{r.site}</span>
                      <span className="ml-2 hidden font-mono text-[11px] text-mute sm:inline">{reasonLabel(r.reason)}</span>
                    </div>
                    <CategoryChip category={r.category} />
                    <span className="hidden w-14 shrink-0 text-right font-mono text-[11px] text-mute sm:block">{fmtMs(r.latency_ms)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {phase === 'done' && run && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-neon" />
              <h1 className="font-display text-2xl font-bold text-bright">Scan {run.status === 'completed' ? 'complete' : run.status}</h1>
            </div>
            <div className="flex gap-2">
              <Link to={`/scan/${run.id}`} className="rounded-md border border-line2 px-4 py-2 text-sm text-fog hover:text-bright">Permalink</Link>
              <button onClick={reset} className="btn-neon inline-flex items-center gap-2 rounded-md px-4 py-2 font-display text-sm font-semibold">
                <Fingerprint className="h-4 w-4" /> New scan
              </button>
            </div>
          </div>
          {streamError && <ErrorNote message={streamError} />}
          <ScanResults run={run} results={results} />
        </div>
      )}

      {phase === 'error' && (
        <div className="flex flex-col gap-4">
          <ErrorNote message={streamError || 'The scan could not be completed.'} />
          <div className="flex gap-3">
            <button onClick={() => setPhase('consent')} className="btn-neon rounded-md px-5 py-2.5 font-display text-sm font-semibold">Back to consent gate</button>
            <Link to="/status" className="rounded-md border border-line2 px-5 py-2.5 text-sm text-fog">Check platform status</Link>
          </div>
        </div>
      )}
    </div>
  );
}
