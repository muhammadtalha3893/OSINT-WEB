import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { SectionTag } from '../components/ui';

const TIERS = [
  {
    name: 'Self-Audit', price: '$0', period: 'forever', primary: true,
    tagline: 'For individuals auditing their own footprint.',
    items: ['Consent-gated username, email & phone scans', 'Live SSE streaming with honest UNKNOWN', 'Triage dashboard + identity pivot map', 'JSON export including the audit block', '15 scans/hour fair-use limit'],
    cta: 'Start free scan', to: '/scan',
  },
  {
    name: 'Investigator', price: '$29', period: '/month', primary: false,
    tagline: 'For OSINT investigators and fraud analysts.',
    items: ['Everything in Self-Audit', 'CSV evidence exports', 'Consent-backed watchlists & re-scan prefill', 'Priority scan queue', 'Extended audit history'],
    cta: 'Arrange access', to: '/contact',
  },
  {
    name: 'Team / Brand', price: 'Custom', period: '', primary: false,
    tagline: 'For fraud/risk teams and brand protection.',
    items: ['Shared team audit trail', 'Adapter removal liaison with platforms', 'Custom adapter requests', 'Onboarding & responsible-use training', 'Volume arrangements'],
    cta: 'Contact sales', to: '/contact',
  },
];

const FAQ = [
  { q: 'Is the free tier really functional?', a: 'Yes — it is the same engine: real probes, real streaming, real exports, real audit trail. Paid tiers add workflow, not truth.' },
  { q: 'Why is billing not enabled?', a: 'This deployment does not integrate a payment processor. Paid tiers are arranged through the contact form; nothing is charged automatically.' },
  { q: 'Do you sell scan data?', a: 'Never. Scan data belongs to the requester, is masked in every view, and can be deleted on request. See the Privacy Policy.' },
  { q: 'Can I scan other people?', a: 'Only with their explicit authorization or a lawful basis you attest to at the consent gate. Unauthorized scanning violates the Terms and Ethics policy.' },
];

export default function Pricing() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionTag>Pricing</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Honest tooling, honest pricing</h1>
      <p className="mt-3 max-w-2xl text-mute">Every tier runs the same consent-gated engine. Paid plans are arranged via contact — no payment processor is connected in this deployment, and nothing is ever charged automatically.</p>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {TIERS.map((t) => (
          <div key={t.name} className={`panel relative flex flex-col rounded-xl p-6 ${t.primary ? 'border-neon/40 panel-glow' : ''}`}>
            {t.primary && <span className="mono-label absolute right-4 top-4 rounded bg-neon/10 px-2 py-1 text-neon">Free</span>}
            <h2 className="font-display text-xl font-semibold text-bright">{t.name}</h2>
            <p className="mt-1 text-sm text-mute">{t.tagline}</p>
            <p className="mt-4 font-display text-4xl font-bold text-bright">{t.price}<span className="text-base font-normal text-mute">{t.period}</span></p>
            <ul className="mt-5 flex-1 space-y-2.5">
              {t.items.map((it) => (
                <li key={it} className="flex items-start gap-2 text-sm text-fog">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neon" /> {it}
                </li>
              ))}
            </ul>
            <Link to={t.to} className={`mt-6 inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 font-display text-sm font-semibold ${t.primary ? 'btn-neon' : 'border border-line2 text-fog hover:border-neon/40 hover:text-neon'}`}>
              {t.cta} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ))}
      </div>

      <h2 className="mt-14 font-display text-2xl font-bold text-bright">Questions</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {FAQ.map((f) => (
          <div key={f.q} className="panel rounded-xl p-5">
            <h3 className="font-display font-semibold text-bright">{f.q}</h3>
            <p className="mt-2 text-sm leading-relaxed text-mute">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
