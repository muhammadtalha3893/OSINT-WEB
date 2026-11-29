import { useEffect, useState } from 'react';
import type { ChangelogEntry } from '../lib/types';
import { fmtDate, getJSON } from '../lib/api';
import { ErrorNote, SectionTag, Spinner } from '../components/ui';

export default function Changelog() {
  const [entries, setEntries] = useState<ChangelogEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    getJSON<ChangelogEntry[]>('/api/changelog')
      .then(setEntries)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load changelog'));
  };
  useEffect(load, []);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <SectionTag tone="inf">Company</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Changelog</h1>
      <p className="mt-2 text-mute">What shipped, when, and why.</p>

      {error ? (
        <div className="mt-8"><ErrorNote message={error} onRetry={load} /></div>
      ) : !entries ? (
        <Spinner label="Loading releases" />
      ) : (
        <div className="mt-10 space-y-6">
          {entries.map((e) => (
            <article key={e.id} className="panel relative rounded-xl p-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-sm font-semibold text-neon">v{e.version}</span>
                <span className={`mono-label rounded px-2 py-0.5 ${e.tag === 'fix' ? 'bg-warn/10 text-warn' : e.tag === 'launch' ? 'bg-neon/10 text-neon' : 'bg-inf/10 text-inf'}`}>{e.tag}</span>
                <span className="ml-auto font-mono text-xs text-mute">{fmtDate(e.released_at)}</span>
              </div>
              <h2 className="mt-3 font-display text-xl font-semibold text-bright">{e.title}</h2>
              <ul className="mt-3 space-y-2">
                {(e.items || []).map((it, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-fog">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neon/70" /> {it}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
