import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Health } from '../lib/types';
import { getJSON } from '../lib/api';

interface HealthState {
  health: Health | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const HealthContext = createContext<HealthState>({ health: null, loading: true, error: null, refresh: async () => {} });

export function HealthProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    // Fetch GET /api/health (relative) on load; on failure retry exactly once,
    // then surface the error so the stats bar renders "—" — never a stale 0.
    const delays = [0, 1500];
    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt]) await new Promise((r) => setTimeout(r, delays[attempt]));
      try {
        const h = await getJSON<Health>('/api/health');
        setHealth(h);
        setError(null);
        setLoading(false);
        return;
      } catch (e) {
        if (attempt === delays.length - 1) {
          setError(e instanceof Error ? e.message : 'Health check failed');
          setLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return <HealthContext.Provider value={{ health, loading, error, refresh }}>{children}</HealthContext.Provider>;
}

export const useHealth = () => useContext(HealthContext);
