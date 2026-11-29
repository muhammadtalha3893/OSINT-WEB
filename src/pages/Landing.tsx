import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ScanLine, BookOpen, ShieldCheck, Radio, HelpCircle, Share2, ScrollText, FileDown,
  ArrowRight, Globe, KeyRound, Hash, ShieldOff, ChevronRight,
} from 'lucide-react';
import { useHealth } from '../context/HealthContext';
import type { Adapter } from '../lib/types';
import { getJSON } from '../lib/api';
import StatCounter from '../components/StatCounter';
import TrustStrip from '../components/TrustStrip';
import HowItWorks from '../components/HowItWorks';
import { CategoryChip, SectionTag } from '../components/ui';

function RegistryFeed() {
  const { health } = useHealth();
  const [adapters, setAdapters] = useState<Adapter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);

  const load = () => {
    setError(null);
    getJSON<Adapter[]>('/api/adapters')
      .then(setAdapters)
      .catch((e) => setError(e instanceof Error ? e.message : 'Registry unreachable'));
  };
  useEffect(load, []);
  useEffect(() => {
    if (!adapters || adapters.length === 0) return;
    const t = setInterval(() => setOffset((o) => (o + 7) % adapters.length), 2800);
    return () => clearInterval(t);
  }, [adapters]);

  const windowRows = useMemo(() => {
    if (!adapters || adapters.length === 0) return [];
    return Array.from({ length: Math.min(7, adapters.length) }, (_, i) => adapters[(offset + i) % adapters.length]);
  }, [adapters, offset]);

  const catCount = useMemo(() => (adapters ? new Set(adapters.map((a) => a.category)).size : 0), [adapters]);

  return (
    <div className="panel panel-glow overflow-hidden rounded-xl">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <span className="mono-label flex items-center gap-2 text-neon">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-neon" /> Live registry
        </span>
        <span className="font-mono text-[11px] text-mute">/api/adapters</span>
      </div>
      <div className="min-h-[292px]">
        {error ? (
          <div className="flex h-[292px] flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-danger">{error}</p>
            <button onClick={load} className="rounded border border-danger/40 px-3 py-1.5 font-mono text-xs uppercase text-danger">Retry</button>
          </div>
        ) : !adapters ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-9 animate-pulse rounded bg-panel2" />
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-line/40">
            {windowRows.map((a) => (
              <li key={a.id} className="row-in flex items-center justify-between gap-3 px-4 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-bright">{a.site}</p>
                    <p className="truncate font-mono text-[11px] text-mute">{a.domain}</p>
                  </div>
                </div>
                <CategoryChip category={a.category} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="border-t border-line/70 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-mute">
        {health?.coverage
          ? `${health.coverage.username} username · ${health.coverage.email} email · ${health.coverage.phone} phone surfaces`
          : adapters ? `${adapters.length} adapters · ${catCount} categories` : 'Syncing registry…'}
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: ShieldCheck, title: 'Consent-gated by design', body: 'Every scan is blocked until ownership or authorization is confirmed. The consent version and timestamp are written to the audit trail before a single probe fires.' },
  { icon: Radio, title: 'Real-time SSE streaming', body: 'Results stream over server-sent events as each public surface answers. Watch EXISTS, NOT FOUND, and UNKNOWN land live — no fake progress bars.' },
  { icon: HelpCircle, title: 'Honest UNKNOWN', body: 'Bot walls, rate limits, timeouts, and ambiguous SPAs are reported as UNKNOWN with the exact reason. We never inflate a maybe into an EXISTS.' },
  { icon: Share2, title: 'Identity pivot map', body: 'Discoveries cluster by category into a pivot graph. Click any node for its evidence URL, HTTP status, latency, and the site’s own opt-out path.' },
  { icon: ScrollText, title: 'Audit on every scan', body: 'Who requested it, what was scanned, when consent was granted, and which consent version — stored for every run and included in every export.' },
  { icon: FileDown, title: 'Export & monitor', body: 'One-click JSON/CSV exports with the full audit block. Keep identities on a consent-backed watchlist and re-audit with a fresh gate.' },
];

const METHODS = [
  { icon: Globe, title: 'Status-code probes', body: 'GET the public profile or registration surface. 200 with a real profile signal → EXISTS, 404 → NOT FOUND, walls and errors → UNKNOWN.' },
  { icon: KeyRound, title: 'Keyless JSON signals', body: 'Public endpoints that answer without credentials — Reddit about.json, Duolingo’s user API, Keybase lookup, GitHub public-email search.' },
  { icon: Hash, title: 'Hash lookups', body: 'Email checks use Gravatar/Libravatar MD5 profile hashes. The address itself is never sent to those surfaces, and evidence URLs are redacted.' },
];

const PLANS = [
  { name: 'Self-Audit', price: '$0', period: 'forever', tagline: 'Own your footprint.', items: ['Consent-gated scans', 'Live SSE results & triage', 'Identity pivot map', 'JSON export with audit block'], cta: 'Start free scan', to: '/scan', primary: true },
  { name: 'Investigator', price: '$29', period: '/month', tagline: 'For casework at volume.', items: ['Everything in Self-Audit', 'CSV evidence exports', 'Consent-backed watchlists', 'Priority scan queue'], cta: 'Talk to us', to: '/contact', primary: false },
  { name: 'Team / Brand', price: 'Custom', period: '', tagline: 'Fraud, risk & brand protection.', items: ['Shared audit history', 'Adapter removal liaison', 'Custom adapter requests', 'Onboarding & training'], cta: 'Contact sales', to: '/contact', primary: false },
];

export default function Landing() {
  const { health, loading, error } = useHealth();

  // Fix #4 — eyebrow uses the REAL registry count from /api/health.
  const eyebrow = loading
    ? 'LIVE — SYNCING REGISTRY…'
    : error || !health
      ? 'REGISTRY OFFLINE — SEE STATUS'
      : `LIVE — ${health.adapters} SITE ADAPTERS ONLINE`;

  // Avg scan time: convert avg_scan_ms to seconds (1 decimal) from the same
  // /api/health source the eyebrow uses, so the card and eyebrow never disagree.
  const avgSeconds = health && health.avg_scan_ms != null ? health.avg_scan_ms / 1000 : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="grid items-center gap-10 pb-10 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:pt-20">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: 'easeOut' }}>
          <span
            data-testid="hero-eyebrow"
            className={`mono-label inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 ${error ? 'border-danger/40 bg-danger/5 text-danger' : 'border-neon/30 bg-neon/5 text-neon'}`}
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${error ? 'bg-danger' : 'pulse-dot bg-neon'}`} />
            <span className="truncate">{eyebrow}</span>
          </span>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-bright sm:text-5xl xl:text-6xl">
            Track Every Account.
            <span className="glow-green block text-neon">Own Your Footprint.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-mute sm:text-lg">
            OSINT-WEB scans public registration and login surfaces across the live adapter registry to reveal the accounts tied to an email, username, or phone — then links every discovery into one identity map. Consent first. Evidence always.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/scan" className="btn-neon inline-flex items-center gap-2 rounded-md px-6 py-3 font-display text-base font-semibold">
              <ScanLine className="h-5 w-5" /> Start a consent scan
            </Link>
            <Link to="/docs" className="inline-flex items-center gap-2 rounded-md border border-line2 px-6 py-3 font-display text-base font-semibold text-fog transition hover:border-inf/50 hover:text-inf">
              <BookOpen className="h-5 w-5" /> Read the methods
            </Link>
          </div>

          <p className="mt-5 font-mono text-[11px] uppercase tracking-widest text-mute">
            Consent required · No credential attacks · Public surfaces only
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.12, ease: 'easeOut' }}>
          <RegistryFeed />
        </motion.div>
      </section>

      {/* Trust strip with visible · separators */}
      <div className="border-y border-line/50">
        <TrustStrip />
      </div>

      {/* Stats — real /api/health values, clamped ease-out counters (fix #2) */}
      <section className="py-12" data-testid="stats">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="panel rounded-xl p-5 sm:p-6">
            <p className="font-display text-3xl font-bold text-neon sm:text-4xl">
              <StatCounter stat="adapters" value={health ? health.adapters : error ? null : 0} />
            </p>
            <p className="mono-label mt-2 text-fog">Site adapters online</p>
            <p className="mt-1 text-xs text-mute">live from the registry</p>
          </div>
          <div className="panel rounded-xl p-5 sm:p-6">
            <p className="font-display text-3xl font-bold text-inf sm:text-4xl">
              <StatCounter stat="scans" value={health ? health.scans_today : error ? null : 0} />
            </p>
            <p className="mono-label mt-2 text-fog">Scans today</p>
            <p className="mt-1 text-xs text-mute">UTC day, consented runs</p>
          </div>
          <div className="panel rounded-xl p-5 sm:p-6">
            <p className="font-display text-3xl font-bold text-bright sm:text-4xl">
              <StatCounter stat="avg" value={avgSeconds} suffix={avgSeconds != null ? 's' : ''} decimals={1} />
            </p>
            <p className="mono-label mt-2 text-fog">Avg scan time</p>
            <p className="mt-1 text-xs text-mute">completed runs, end-to-end</p>
          </div>
          <div className="panel rounded-xl p-5 sm:p-6">
            <p className="font-display text-3xl font-bold text-neon sm:text-4xl">
              <StatCounter stat="uptime" value={health ? health.uptime_pct : error ? null : 0} suffix="%" />
            </p>
            <p className="mono-label mt-2 text-fog">Platform uptime</p>
            <p className="mt-1 text-xs text-mute">scan API success rate</p>
          </div>
        </div>
      </section>

      {/* How it works — single badge per step (fix #3) */}
      <div className="py-12">
        <HowItWorks />
      </div>

      {/* Features */}
      <section id="features" className="scroll-mt-24 py-12">
        <div className="mb-10 flex flex-col items-start gap-4">
          <SectionTag>Capabilities</SectionTag>
          <h2 className="font-display text-3xl font-bold text-bright sm:text-4xl">Built for evidence, not guesses</h2>
          <p className="max-w-2xl text-mute">Everything an investigator needs to go from one identifier to a defensible footprint report.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="panel group rounded-xl p-6 transition hover:border-neon/30">
                <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md border border-neon/30 bg-neon/5">
                  <Icon className="h-5 w-5 text-neon" />
                </span>
                <h3 className="font-display text-lg font-semibold text-bright">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{f.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Methods */}
      <section className="py-12">
        <div className="mb-10 flex flex-col items-start gap-4">
          <SectionTag tone="inf">Methods</SectionTag>
          <h2 className="font-display text-3xl font-bold text-bright sm:text-4xl">Three probe families. Zero credential attacks.</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {METHODS.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="panel rounded-xl p-6">
                <Icon className="mb-4 h-6 w-6 text-inf" />
                <h3 className="font-display text-lg font-semibold text-bright">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{m.body}</p>
              </div>
            );
          })}
        </div>
        <div className="panel mt-4 flex flex-col gap-3 rounded-xl border-warn/25 p-5 sm:flex-row sm:items-center">
          <HelpCircle className="h-6 w-6 shrink-0 text-warn" />
          <p className="flex-1 text-sm leading-relaxed text-fog">
            <span className="font-semibold text-warn">UNKNOWN means unknown.</span> When a site blocks datacenter probes, rate-limits, or renders an ambiguous SPA, we say so with the exact reason — we never fabricate an EXISTS. Read the full verdict semantics in the docs.
          </p>
          <Link to="/docs#verdicts" className="inline-flex shrink-0 items-center gap-1 text-sm text-inf hover:underline">
            Verdict semantics <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="py-12">
        <div className="mb-10 flex flex-col items-start gap-4">
          <SectionTag>Pricing</SectionTag>
          <h2 className="font-display text-3xl font-bold text-bright sm:text-4xl">Start free. Scale when the casework does.</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={`panel relative flex flex-col rounded-xl p-6 ${p.primary ? 'border-neon/40 panel-glow' : ''}`}>
              {p.primary && <span className="mono-label absolute right-4 top-4 rounded bg-neon/10 px-2 py-1 text-neon">Start here</span>}
              <h3 className="font-display text-lg font-semibold text-bright">{p.name}</h3>
              <p className="mt-1 text-sm text-mute">{p.tagline}</p>
              <p className="mt-4 font-display text-4xl font-bold text-bright">
                {p.price}<span className="text-base font-normal text-mute">{p.period}</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.items.map((it) => (
                  <li key={it} className="flex items-start gap-2 text-sm text-fog">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neon" /> {it}
                  </li>
                ))}
              </ul>
              <Link to={p.to} className={`mt-6 inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 font-display text-sm font-semibold ${p.primary ? 'btn-neon' : 'border border-line2 text-fog hover:border-neon/40 hover:text-neon'}`}>
                {p.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-mute">Self-serve scanning is free for everyone. Paid tiers are arranged via contact — billing is not enabled in this deployment.</p>
      </section>

      {/* Ethics banner */}
      <section className="py-12">
        <div className="panel panel-glow relative overflow-hidden rounded-2xl p-8 sm:p-10">
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center">
            <div className="flex-1">
              <SectionTag>Responsible use</SectionTag>
              <h2 className="mt-4 font-display text-2xl font-bold text-bright sm:text-3xl">Consent-gated. Always.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mute sm:text-base">
                OSINT-WEB exists to shrink footprints, not to expose people. No password attempts, no credential stuffing, no breach data, no private records. Sites can delist themselves from the registry, and every individual gets a direct path to every platform’s own deletion controls.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/ethics" className="inline-flex items-center gap-2 rounded-md border border-neon/40 bg-neon/5 px-5 py-2.5 font-display text-sm font-semibold text-neon hover:bg-neon/10">
                <ShieldCheck className="h-4 w-4" /> Ethics & responsible use
              </Link>
              <Link to="/opt-out" className="inline-flex items-center gap-2 rounded-md border border-line2 px-5 py-2.5 font-display text-sm font-semibold text-fog hover:border-inf/50 hover:text-inf">
                <ShieldOff className="h-4 w-4" /> Opt-out registry
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
