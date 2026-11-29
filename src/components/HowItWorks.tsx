import { Fingerprint, ShieldCheck, Radio, ListChecks, Share2, FileDown } from 'lucide-react';
import { SectionTag } from './ui';

const STEPS = [
  { n: '01', title: 'Enter an identity', body: 'Email, username, or phone. The identifier is validated and masked everywhere it is displayed.', icon: Fingerprint },
  { n: '02', title: 'Pass the consent gate', body: 'No consent, no scan. You confirm ownership or authorization; the exact consent version is recorded.', icon: ShieldCheck },
  { n: '03', title: 'Live scan, streamed', body: 'Server-sent events stream each real probe result as it lands — public registration and login surfaces only.', icon: Radio },
  { n: '04', title: 'Triage the dashboard', body: 'EXISTS, NOT FOUND, and honest UNKNOWN verdicts with evidence URLs, HTTP status, and latency.', icon: ListChecks },
  { n: '05', title: 'Pivot the identity map', body: 'Discoveries link into a category-clustered graph. Click any node for evidence and opt-out paths.', icon: Share2 },
  { n: '06', title: 'Export & monitor', body: 'Download JSON/CSV with the full audit block, or keep the identity on a consent-backed watchlist.', icon: FileDown },
];

/**
 * Each step badge renders exactly once — the decorative ghost numeral was
 * removed so no card ever shows two numbers.
 */
export default function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24">
      <div className="mb-10 flex flex-col items-start gap-4">
        <SectionTag tone="inf">Pipeline</SectionTag>
        <h2 className="font-display text-3xl font-bold text-bright sm:text-4xl">How it works</h2>
        <p className="max-w-2xl text-mute">Six gates between an identifier and an answer. Every gate is real, logged, and consent-bound.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.n} data-step-card className="panel relative overflow-hidden rounded-xl p-6">
              {/* The one and only step badge */}
              <div
                data-step-badge
                className="relative mb-4 inline-flex h-9 w-9 items-center justify-center rounded-md border border-neon/40 bg-neon/10 font-mono text-sm font-semibold text-neon"
              >
                {s.n}
              </div>
              <div className="relative flex items-center gap-2">
                <Icon className="h-4 w-4 text-inf" />
                <h3 className="font-display text-lg font-semibold text-bright">{s.title}</h3>
              </div>
              <p className="relative mt-2 text-sm leading-relaxed text-mute">{s.body}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
