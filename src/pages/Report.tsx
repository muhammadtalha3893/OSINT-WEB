import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ScanResult, ScanRun } from '../lib/types';
import { getJSON } from '../lib/api';
import { ErrorNote, Spinner } from '../components/ui';
import ScanResults from '../components/ScanResults';

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<ScanRun | null>(null);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const load = async () => {
      try {
        const report = await getJSON<{ run: ScanRun; results: ScanResult[] }>(`/api/scans?id=${encodeURIComponent(id)}`);
        if (!alive) return;
        setRun(report.run);
        setResults(report.results);
        setError(null);
        setLoading(false);
        if (report.run.status === 'queued' || report.run.status === 'running') {
          timer = setTimeout(load, 3000);
        }
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : 'Failed to load report');
        setLoading(false);
      }
    };
    load();
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [id]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {loading ? (
        <Spinner label="Loading scan report" />
      ) : error ? (
        <div className="flex flex-col gap-4">
          <ErrorNote message={error} />
          <Link to="/scan" className="btn-neon w-fit rounded-md px-5 py-2.5 font-display text-sm font-semibold">Start a new scan</Link>
        </div>
      ) : run ? (
        <div className="flex flex-col gap-6">
          {(run.status === 'running' || run.status === 'queued') && (
            <p className="rounded border border-inf/30 bg-inf/5 px-4 py-3 text-sm text-inf">
              This scan is still running — the report refreshes automatically every 3 seconds.
            </p>
          )}
          <ScanResults run={run} results={results} />
        </div>
      ) : null}
    </div>
  );
}
