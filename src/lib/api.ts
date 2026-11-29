import type { IdentityType, ScanResult, ScanRun, Verdict } from './types';

export const CONSENT_VERSION = 'v1.2-2026-11';

export const CONSENT_POINTS = [
  'I own this identifier, or I have explicit authorization from its owner to audit it.',
  'This scan is for personal privacy, security, fraud prevention, or lawful investigative purposes only.',
  'I understand OSINT-WEB queries public registration/login surfaces only — it never attempts passwords, credential stuffing, breach data, or private records.',
  'I accept that an audit record (who / what / when / consent) is stored for this scan.',
];

export function requesterId(): string {
  try {
    let rid = localStorage.getItem('ow_rid');
    if (!rid) {
      rid = (crypto.randomUUID ? crypto.randomUUID() : 'r-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
      localStorage.setItem('ow_rid', rid);
    }
    return rid;
  } catch {
    return 'anon-session';
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body && typeof body.error === 'string') return body.error;
  } catch { /* not json */ }
  return `Request failed (${res.status})`;
}

export async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

export async function deleteJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

export function validateIdentity(type: IdentityType, value: string): string | null {
  const v = value.trim();
  if (!v) return 'Enter an identity to scan.';
  if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email address.';
  if (type === 'username' && !/^[A-Za-z0-9][A-Za-z0-9._-]{1,38}$/.test(v)) return 'Usernames are 2–39 chars: letters, numbers, dot, dash, underscore.';
  if (type === 'phone' && !/^\+?[0-9][0-9 ().-]{6,17}$/.test(v)) return 'Enter a valid international phone number, e.g. +1 555 0100.';
  return null;
}

export const REASON_LABELS: Record<string, string> = {
  http_200: 'Public surface responded 200 OK',
  http_200_body: '200 OK, absence marker not present',
  http_404: 'Public surface returned 404',
  body_marker: 'Absence marker found in page body',
  body_marker_absent: 'Presence marker missing from page body',
  json_signal: 'Public JSON signal present',
  json_signal_absent: 'Public JSON signal absent',
  redirect_login: 'Redirected to login/home — no such profile',
  redirect_ambiguous: 'Redirect target is ambiguous',
  ambiguous_surface: 'SPA answers 200 for any path — unconfirmable without a browser',
  blocked_401: 'Blocked by auth wall (401)',
  blocked_403: 'Blocked by bot protection (403)',
  blocked_wall: 'Bot-check wall served instead of profile',
  rate_limited: 'Rate-limited by the site (429)',
  server_error: 'Site returned a server error',
  timeout: 'Probe timed out (3.5s)',
  network_error: 'Network/DNS error reaching the site',
  no_public_endpoint: 'No keyless public lookup exists for this surface',
  time_budget: 'Skipped — scan time budget reached',
  unparseable_response: 'Response was not the expected JSON',
  variant_hit: 'Confirmed via an alternate URL variant',
  browser_fallback_unavailable: 'JS-only surface; browser-render fallback not available in this deployment',
};

export function reasonLabel(reason: string): string {
  return REASON_LABELS[reason] || reason;
}

export const VERDICT_META: Record<Verdict, { label: string; color: string; text: string; border: string; bg: string }> = {
  EXISTS: { label: 'EXISTS', color: '#00FF88', text: 'text-neon', border: 'border-neon/40', bg: 'bg-neon/10' },
  NOT_FOUND: { label: 'NOT FOUND', color: '#44607E', text: 'text-mute', border: 'border-line2', bg: 'bg-panel2' },
  UNKNOWN: { label: 'UNKNOWN', color: '#FFC24B', text: 'text-warn', border: 'border-warn/40', bg: 'bg-warn/10' },
};

export function fmtMs(ms: number | null | undefined): string {
  if (ms == null) return '—';
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
}

export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC' }) + ' UTC';
}

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportJSON(run: ScanRun, results: ScanResult[]) {
  const payload = {
    tool: 'OSINT-WEB',
    exported_at: new Date().toISOString(),
    audit: {
      who: run.requester,
      what: { identity_type: run.identity_type, identity: run.identity_masked },
      when: { consent_at: run.consent_at, started_at: run.started_at, finished_at: run.finished_at },
      consent: { granted: run.consent, version: run.consent_version },
    },
    scan: {
      id: run.id,
      status: run.status,
      mode: run.mode || 'full',
      duration_ms: run.duration_ms,
      exists: run.exists_count,
      not_found: run.not_found_count,
      unknown: run.unknown_count,
    },
    results: results.map((r) => ({
      site: r.site,
      domain: r.domain,
      category: r.category,
      verdict: r.verdict,
      method: r.method || 'direct',
      confidence: r.confidence || 'observed',
      pivot_handle: r.pivot_handle || null,
      reason: r.reason,
      reason_detail: reasonLabel(r.reason),
      evidence_url: r.evidence_url,
      http_status: r.http_status,
      latency_ms: r.latency_ms,
      checked_at: r.checked_at,
    })),
  };
  download(`osint-web-${run.id.slice(0, 8)}.json`, JSON.stringify(payload, null, 2), 'application/json');
}

export function exportCSV(run: ScanRun, results: ScanResult[]) {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const header = 'site,domain,category,verdict,method,confidence,pivot_handle,reason,reason_detail,http_status,latency_ms,evidence_url,checked_at';
  const rows = results.map((r) =>
    [r.site, r.domain, r.category, r.verdict, r.method || 'direct', r.confidence || 'observed', r.pivot_handle || '', r.reason, reasonLabel(r.reason), r.http_status, r.latency_ms, r.evidence_url, r.checked_at].map(esc).join(',')
  );
  download(`osint-web-${run.id.slice(0, 8)}.csv`, [header, ...rows].join('\n'), 'text/csv');
}
