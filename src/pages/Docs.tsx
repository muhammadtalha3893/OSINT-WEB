import { Link } from 'react-router-dom';
import { SectionTag } from '../components/ui';
import { REASON_LABELS } from '../lib/api';

const ENDPOINTS = [
  { method: 'GET', path: '/api/health', desc: 'Live enabled-adapter count, coverage { username, email, phone, pivot_enabled }, scans today (UTC), average completed-scan duration, uptime %, version. Powers the landing counters, eyebrow and coverage line.' },
  { method: 'GET', path: '/api/adapters', desc: 'Full adapter registry: site, domain, category, tier, enabled flag, verification_status + last_verified_at, supported identity types, probe method, opt-out URL, and latest real verdict per adapter.' },
  { method: 'POST', path: '/api/scans', desc: 'Create a scan. Requires identity_type (email|username|phone), identity_value, consent: true, consent_version, requester; optional mode (quick|full). Returns 400 without consent. Rate limit: 15/hour per requester.' },
  { method: 'GET', path: '/api/scan-stream?id=…', desc: 'Server-sent events: meta (total probes, mode, pivot handles), result (one per probe, streamed live; email-pivot rows carry method=email_pivot, confidence=derived), done (summary), error. One request per domain at a time.' },
  { method: 'GET', path: '/api/verify?offset=…&limit=…', desc: 'Run the verification protocol over a slice of the registry: positive fixture + negative gibberish probes; sets verification_status, last_verified_at and enables passing adapters / disables failures. Re-run nightly via an external scheduler to auto-disable regressions.' },
  { method: 'GET', path: '/api/scans?id=…', desc: 'Scan report: run metadata (identity masked) + all persisted results. Without id: the latest 60 runs for the audit log.' },
  { method: 'GET', path: '/api/monitors?requester=…', desc: 'List your consent-backed watchlist (masked). With id: owner-only fetch for re-scan prefill. POST creates from a run; DELETE removes.' },
  { method: 'GET', path: '/api/opt-outs', desc: 'Opt-out request counts and your own logged requests. POST logs a removal-assistance request against a site.' },
  { method: 'GET', path: '/api/changelog', desc: 'Release history, newest first.' },
  { method: 'POST', path: '/api/contact', desc: 'Store a contact message (general, security, adapter-removal, sales, press, data-deletion).' },
];

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-ink/80 p-4 font-mono text-xs leading-relaxed text-inf">
      {children}
    </pre>
  );
}

export default function Docs() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionTag tone="inf">Documentation</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Methods, verdicts & API</h1>
      <p className="mt-3 max-w-2xl text-mute">How OSINT-WEB probes public surfaces, what each verdict honestly means, and how to drive it programmatically. All endpoints are relative to this deployment.</p>

      <nav className="mt-6 flex flex-wrap gap-2 font-mono text-xs">
        {[['#methods', 'Methods'], ['#verdicts', 'Verdicts'], ['#coverage', 'Coverage'], ['#pivot', 'Pivot engine'], ['#phone', 'Phone matrix'], ['#verification', 'Verification'], ['#api', 'API'], ['#limits', 'Limits'], ['#optout', 'Opt-out']].map(([href, label]) => (
          <a key={href} href={href} className="rounded border border-line px-3 py-1.5 text-fog hover:border-inf/50 hover:text-inf">{label}</a>
        ))}
      </nav>

      <section id="methods" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Probe methods</h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-fog">
          <p><span className="font-semibold text-neon">Status probes.</span> A single GET against the public profile URL (for example <span className="font-mono text-inf">https://github.com/&#123;username&#125;</span>). A 200 with a genuine profile signal means EXISTS; 404/410 means NOT FOUND; 401/403/429/5xx, timeouts, and DNS failures are UNKNOWN with the precise reason.</p>
          <p><span className="font-semibold text-neon">Body markers.</span> Some surfaces (Steam, Hacker News, eBay) always answer 200, so we look for the site's own absence marker — e.g. “The specified profile could not be found” — in the response body. Bot-check walls are detected and downgraded to UNKNOWN, never EXISTS.</p>
          <p><span className="font-semibold text-neon">Keyless JSON signals.</span> Public endpoints that answer without credentials: Reddit's about.json, Duolingo's user lookup, Keybase's email lookup, GitHub's public-email search. A present signal → EXISTS; an explicitly empty signal → NOT FOUND; unparseable or blocked → UNKNOWN.</p>
          <p><span className="font-semibold text-neon">Hash lookups.</span> Email checks against Gravatar and Libravatar use the MD5 of the normalized address — the address itself is never transmitted to those surfaces. Evidence URLs containing raw emails or phone numbers are redacted before storage.</p>
          <p><span className="font-semibold text-neon">Subdomain probes.</span> Tumblr, itch.io, Bandcamp, Carrd, Substack, Gumroad and Newgrounds expose profiles as subdomains; a missing subdomain 404s cleanly.</p>
          <p className="rounded border border-danger/30 bg-danger/5 p-4 text-danger">We never attempt passwords, credential stuffing, token replay, breach corpora, session hijacking, or private APIs. If a surface cannot be checked without credentials, it is registered as “No public surface” and reported UNKNOWN.</p>
        </div>
      </section>

      <section id="verdicts" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Verdict semantics</h2>
        <p className="mt-3 text-sm text-mute">Three verdicts only. UNKNOWN is a first-class, honest outcome — it is never silently converted into EXISTS.</p>
        <div className="panel mt-4 overflow-hidden rounded-xl">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 font-mono text-[11px] uppercase tracking-wider text-mute">
                <th className="px-4 py-3">Reason code</th>
                <th className="px-4 py-3">Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {Object.entries(REASON_LABELS).map(([code, label]) => (
                <tr key={code}>
                  <td className="px-4 py-2.5 font-mono text-xs text-inf">{code}</td>
                  <td className="px-4 py-2.5 text-fog">{label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="coverage" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Coverage honesty</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-fog">
          <p><span className="font-semibold text-bright">Username:</span> the broadest coverage — 250+ public profile URL patterns across social, developer, gaming, creative, shopping, crypto, professional and regional categories. Each adapter is verified before it is enabled.</p>
          <p><span className="font-semibold text-bright">Email:</span> 20+ registered checks. Real keyless probes are hash-first (Gravatar & Libravatar MD5 + SHA-256, Firefox Accounts) plus Keybase, GitHub public-email search and Duolingo. Sites with no keyless endpoint are registered honestly as “no_public_surface”. The pivot engine adds derived username coverage.</p>
          <p><span className="font-semibold text-bright">Phone:</span> 12+ registered surfaces — your own number only, format-normalized and checked against public business/classified directories. We never trigger SMS, OTP or messaging-app dispatch.</p>
          <p>Probes originate from datacenter IPs, so consumer platforms with aggressive bot protection frequently return UNKNOWN. That is the truthful answer, and the reason is always shown.</p>
        </div>
      </section>

      <section id="pivot" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Email pivot engine</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-fog">
          <p>After the direct email checks, an email scan normalizes the address (lowercase, strip <span className="font-mono text-inf">+tag</span>, canonicalize dots for Gmail only) and derives 3–8 candidate handles from the local part: the handle itself, <span className="font-mono text-inf">first.last</span>, <span className="font-mono text-inf">firstlast</span>, <span className="font-mono text-inf">f.last</span>, <span className="font-mono text-inf">first_last</span>, <span className="font-mono text-inf">first-last</span>, and a trailing-digit-stripped variant.</p>
          <p>Those handles are probed against the enabled username registry in the same scan. Every such row is marked <span className="font-mono text-neon">method: email_pivot</span> and <span className="font-mono text-inf">confidence: derived</span> — a heuristic lead, never presented as a direct hit. The report badges them “derived” and exports carry the method/confidence/handle.</p>
          <p className="rounded border border-inf/25 bg-inf/5 p-4 text-inf">Derived ≠ confirmed. A pivot hit means “an account with a handle plausibly derived from your email exists here” — verify ownership yourself before acting.</p>
        </div>
      </section>

      <section id="phone" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Phone format matrix</h2>
        <p className="mt-3 text-sm text-mute">The number is normalized once; each adapter picks the format its public surface expects. Detection uses a country-prefix map (trunk-0 awareness).</p>
        <div className="panel mt-4 overflow-hidden rounded-xl">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-line/70 font-mono text-[11px] uppercase tracking-wider text-mute"><th className="px-4 py-3">Token</th><th className="px-4 py-3">Format</th><th className="px-4 py-3">Example (fictional 555)</th></tr></thead>
            <tbody className="divide-y divide-line/40 font-mono text-xs">
              <tr><td className="px-4 py-2.5 text-inf">{'{p}'}</td><td className="px-4 py-2.5 text-fog">E.164 digits</td><td className="px-4 py-2.5 text-mute">15550100</td></tr>
              <tr><td className="px-4 py-2.5 text-inf">{'{p_plus}'}</td><td className="px-4 py-2.5 text-fog">+E.164</td><td className="px-4 py-2.5 text-mute">+15550100</td></tr>
              <tr><td className="px-4 py-2.5 text-inf">{'{p_00}'}</td><td className="px-4 py-2.5 text-fog">00E.164</td><td className="px-4 py-2.5 text-mute">0015550100</td></tr>
              <tr><td className="px-4 py-2.5 text-inf">{'{p_national}'}</td><td className="px-4 py-2.5 text-fog">National (trunk-0 if detected)</td><td className="px-4 py-2.5 text-mute">5550100</td></tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-fog">Public-directory visibility checks (business directories, classifieds, marketplace listings) return <span className="font-semibold text-neon">LISTED → EXISTS</span> with the listing URL as evidence. Tier-C signup signals are only used where a keyless form reveals “already registered” <span className="font-semibold text-danger">without sending any SMS/OTP</span>.</p>
      </section>

      <section id="verification" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Verification protocol</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-fog">
          <p>Every adapter is verified before it is enabled, via <span className="font-mono text-inf">/api/verify</span>:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li><span className="font-semibold text-neon">Positive:</span> a known-public, placeholder-style / organizational fixture handle must return EXISTS or a documented UNKNOWN.</li>
            <li><span className="font-semibold text-neon">Negative:</span> the gibberish handle <span className="font-mono text-inf">zzq7xk2m9pw4n1</span> must return NOT FOUND or UNKNOWN — never EXISTS.</li>
            <li>Passing adapters are enabled; failing adapters ship <span className="font-semibold text-danger">DISABLED</span>. Status and <span className="font-mono text-inf">last_verified_at</span> are stored on the adapter and exposed in the registry.</li>
            <li>Re-verify nightly (external scheduler hits <span className="font-mono text-inf">/api/verify</span> in slices); regressions are auto-disabled.</li>
          </ul>
          <p className="rounded border border-line bg-ink/50 p-4 text-mute">Data policy: all development and testing uses placeholder identifiers only — handles like <span className="font-mono text-inf">sample_user_q7x9</span>, emails like <span className="font-mono text-inf">placeholder@example.com</span> (RFC 2606), phones like <span className="font-mono text-inf">+1 555 0100</span> (fictional 555). Positive fixtures are organizational/brand accounts, never real personal data.</p>
        </div>
      </section>

      <section id="api" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">API reference</h2>
        <p className="mt-3 text-sm text-mute">JSON over HTTPS, CORS-enabled, no keys required for read endpoints. Scans require an explicit consent payload.</p>
        <div className="panel mt-4 overflow-hidden rounded-xl">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 font-mono text-[11px] uppercase tracking-wider text-mute">
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-4 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {ENDPOINTS.map((e) => (
                <tr key={e.path + e.method}>
                  <td className="whitespace-nowrap px-4 py-3 align-top">
                    <span className="font-mono text-[10px] text-neon">{e.method}</span>
                    <p className="font-mono text-xs text-inf">{e.path}</p>
                  </td>
                  <td className="px-4 py-3 text-fog">{e.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="mt-6 font-display text-lg font-semibold text-bright">Example: consented scan</h3>
        <div className="mt-3 space-y-3">
          <Code>{`curl -X POST /api/scans \\
  -H 'Content-Type: application/json' \\
  -d '{
    "identity_type": "username",
    "identity_value": "sample_user_q7x9",
    "consent": true,
    "consent_version": "v1.2-2026-11",
    "requester": "your-audit-reference",
    "mode": "full"
  }'
# → 201 { "id": "<scan id>", "status": "queued", ... }

curl -N '/api/scan-stream?id=<scan id>'
# event: meta   → { "total": <adapter count>, ... }
# event: result → { "site": "GitHub", "verdict": "EXISTS", ... }
# event: done   → { "status": "completed", "EXISTS": n, ... }`}</Code>
          <p className="text-xs text-mute">Without <span className="font-mono">consent: true</span> the API returns 400 and nothing is scanned. Every run stores who / what / when / consent-version.</p>
        </div>
      </section>

      <section id="limits" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Limits & fairness</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-fog">
          <li>15 scans per hour per requester reference.</li>
          <li><span className="font-semibold text-bright">Quick</span> scans Tier A surfaces; <span className="font-semibold text-bright">Full</span> scans Tier A+B+C. Global concurrency 14 (Quick) / 24 (Full), but strictly <span className="font-semibold text-neon">one request per domain at a time</span>.</li>
          <li>Up to 2 URL variants per miss (www/mobile, /user/ vs /u/); mirror/API endpoints for known bot walls where keyless. 3.5s per-probe timeout (2.5s for pivot probes).</li>
          <li>Full budget 105s, Quick 45s; remaining adapters report UNKNOWN / time_budget. (Function duration is bounded by the deployment's serverless limit.)</li>
          <li>An optional <span className="font-mono text-inf">browser_fallback</span> flag marks top JS-only profiles; the Playwright render is not available in this serverless deployment, so those surfaces report UNKNOWN / browser_fallback_unavailable honestly.</li>
          <li>A descriptive User-Agent identifies the scanner. Rate-limited sites (429) are UNKNOWN and never retried within the run.</li>
        </ul>
      </section>

      <section id="optout" className="scroll-mt-24 pt-12">
        <h2 className="font-display text-2xl font-bold text-bright">Opt-out instructions</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-fog">
          <p><span className="font-semibold text-bright">Individuals:</span> every EXISTS node in your report links to that platform's own account-deletion or privacy controls. The <Link to="/opt-out" className="text-inf hover:underline">Site Opt-Out Registry</Link> collects all of them in one searchable place, and you can log a removal-assistance request.</p>
          <p><span className="font-semibold text-bright">Site operators:</span> to delist your site from the adapter registry or correct a probe method, use the <Link to="/contact" className="text-inf hover:underline">contact form</Link> with topic “Adapter removal request”. Verified operator requests are honored and recorded in the changelog.</p>
        </div>
      </section>
    </div>
  );
}
