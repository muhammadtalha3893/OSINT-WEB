import { Link } from 'react-router-dom';
import { Radar, ShieldCheck } from 'lucide-react';

const COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Methods', to: '/docs#methods' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Docs', to: '/docs' },
      { label: 'API', to: '/docs#api' },
      { label: 'Adapter Status', to: '/adapters' },
    ],
  },
  {
    title: 'Trust',
    links: [
      { label: 'Ethics & Responsible Use', to: '/ethics' },
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
      { label: 'Site Opt-Out Registry', to: '/opt-out' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Contact', to: '/contact' },
      { label: 'Status Page', to: '/status' },
      { label: 'Changelog', to: '/changelog' },
    ],
  },
];

/** Fix #1 — full landing footer: Product / Trust / Company + bottom bar. */
export default function Footer() {
  return (
    <footer data-testid="site-footer" className="relative z-10 mt-24 border-t border-line/70 bg-abyss/80">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-neon/40 bg-neon/10">
                <Radar className="h-4 w-4 text-neon" />
              </span>
              <span className="font-display text-lg font-bold text-bright">
                OSINT<span className="text-neon">-</span>WEB
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">
              Track Every Account. Own Your Footprint. Consent-gated scans of public registration surfaces — with an honest UNKNOWN and an audit trail on every run.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded border border-neon/25 bg-neon/5 px-3 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-neon" />
              <span className="mono-label text-neon">Consent required</span>
            </div>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="mb-4 font-mono text-[11px] tracking-[0.18em] text-mute">{col.title}</h3>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-sm text-fog transition hover:text-neon">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-line/60">
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <p data-testid="footer-bottom" className="text-center font-mono text-xs leading-relaxed text-mute">
            © 2026 OSINT-WEB · Consent-gated OSINT · No credential attacks ever
          </p>
        </div>
      </div>
    </footer>
  );
}
