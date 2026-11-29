export type IdentityType = 'email' | 'username' | 'phone';
export type Verdict = 'EXISTS' | 'NOT_FOUND' | 'UNKNOWN';

export interface Health {
  ok: boolean;
  db: boolean;
  adapters: number;
  registry_total?: number;
  coverage?: { username: number; email: number; phone: number; pivot_enabled: boolean };
  enabled?: { username: number; email: number; phone: number };
  scans_today: number;
  avg_scan_ms: number | null;
  uptime_pct: number;
  version: string;
  latency_ms?: number;
  checked_at: string;
  error?: string;
}

export interface Adapter {
  id: number;
  site: string;
  domain: string;
  category: string;
  supports_username: boolean;
  supports_email: boolean;
  supports_phone: boolean;
  method: string;
  url_template: string | null;
  detection: string;
  signal: string | null;
  spa: boolean;
  reliability: string;
  email_template: string | null;
  email_detection: string | null;
  email_signal: string | null;
  transform: string | null;
  opt_out_url: string | null;
  opt_out_note: string | null;
  tier?: string;
  enabled?: boolean;
  verification_status?: string;
  last_verified_at?: string | null;
  browser_fallback?: boolean;
  fixture_handle?: string | null;
  last_verdict: Verdict | null;
  last_checked_at: string | null;
}

export interface ScanResult {
  id?: number;
  run_id: string;
  adapter_id: number;
  site: string;
  domain: string;
  category: string;
  verdict: Verdict;
  reason: string;
  evidence_url: string | null;
  http_status: number | null;
  latency_ms: number | null;
  checked_at: string;
  method?: string;
  confidence?: string;
  pivot_handle?: string | null;
}

export interface ScanRun {
  id: string;
  identity_type: IdentityType;
  identity_masked: string;
  consent: boolean;
  consent_version: string;
  consent_at: string;
  requester: string;
  status: 'queued' | 'running' | 'completed' | 'aborted' | 'error';
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  exists_count: number;
  not_found_count: number;
  unknown_count: number;
  error: string | null;
  mode?: string;
  pivot_handles?: string[];
}

export interface Monitor {
  id: number;
  identity_type: IdentityType;
  identity_masked: string;
  label: string | null;
  frequency: string;
  consent: boolean;
  consent_version: string;
  requester: string;
  active: boolean;
  created_at: string;
  last_run_id: string | null;
}

export interface ChangelogEntry {
  id: number;
  version: string;
  released_at: string;
  title: string;
  tag: string;
  items: string[];
}

export interface OptOutRequest {
  id: number;
  site: string;
  domain: string | null;
  status: string;
  created_at: string;
  reason?: string;
}
