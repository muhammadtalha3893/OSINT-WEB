<div align="center">

# 🎯 OSINT-WEB

### *Track Every Account. Own Your Footprint.*

**A consent-gated digital-footprint self-audit tool that reveals where an email, username, or phone number is registered — across 277+ public surfaces, with honest evidence on every verdict.**

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![Version](https://img.shields.io/badge/version-1.2.0-brightgreen.svg)
![Consent-gated](https://img.shields.io/badge/consent-gated-00FF88.svg)
![No passwords](https://img.shields.io/badge/no%20passwords%20ever-FF3B5C.svg)
![Honest UNKNOWN](https://img.shields.io/badge/verdicts-honest%20UNKNOWN-00E5FF.svg)

**Live demo →** [osint-web-zv8d.arcada.app](https://osint-web-zv8d.arcada.app) · **Docs →** [/docs](https://osint-web-zv8d.arcada.app/docs)

</div>

---

## 📖 Overview

OSINT-WEB answers one question: **where does this identity already have an account?**

Enter an email, username, or phone number you are authorized to audit, pass the consent gate, and the scanner fans out across the live adapter registry — probing only **public registration and login surfaces** — streaming each result back in real time with the raw HTTP evidence attached. Every confirmed discovery then links into a navigable **identity pivot graph**.

It is built for **defensive use**: people shrinking their own exposure, fraud and risk teams, and investigators working with a lawful basis. It is not, and will never be, a credential-attack tool.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🚦 **Consent-gated scans** | No consent, no scan. The attestation + consent version are written to the audit trail before a single probe fires. |
| ⚡ **Real-time SSE streaming** | Results stream over Server-Sent Events the moment each adapter answers — no fake progress bars. |
| 🧠 **Identity pivot graph** | Discoveries cluster by category into a force-directed map. Click any node for evidence, HTTP status, latency, and the site's own deletion controls. |
| 🪪 **Email pivot engine** | Normalizes the address (lowercase, `+tag` strip, Gmail dot-canonicalization), derives candidate handles, and checks them against the full username registry — rows are honestly badged `derived`, never as direct hits. |
| 📱 **Phone format matrix** | Probes `+E.164`, `00E.164`, and national formats, plus public-directory visibility for listings the user owns. **Never dispatches an SMS or OTP.** |
| ✅ **Honest UNKNOWN** | Bot walls, rate limits, timeouts, and ambiguous SPAs are reported as UNKNOWN *with the exact reason code* — never inflated into an EXISTS. |
| 🔍 **Verification protocol** | Every adapter must pass a positive *and* a negative (gibberish-handle) test before enabling; nightly re-verification auto-disables regressions. |
| 📊 **Audit on every scan** | Who requested it, what was scanned, when consent was granted, which consent version — stored on every run and included in every export. |
| 📤 **JSON/CSV exports** | Evidence-grade exports with the full audit block, or print the dashboard to PDF. |
| 🛡️ **Per-site politeness engine** | One request per adapter per scan, 1 per domain concurrently, 3.5s probe timeout, exponential backoff on 429, robots.txt honored, per-adapter kill switches. |

---

## 🧠 How It Works

```text
  ┌──────────────┐   ┌───────────────┐   ┌──────────────────┐
  │ 1 · Identity │──▶│ 2 · Consent   │──▶│ 3 · Live scan    │
  │ email/ user/ │   │ gate (stored  │   │ SSE stream of    │
  │ phone        │   │ + versioned)  │   │ real probes      │
  └──────────────┘   └───────────────┘   └────────┬─────────┘
                                                   │
  ┌──────────────┐   ┌───────────────┐   ┌────────▼─────────┐
  │ 6 · Export & │◀──│ 5 · Identity  │◀──│ 4 · Triage       │
  │ monitor      │   │ pivot map     │   │ dashboard        │
  └──────────────┘   └───────────────┘   └──────────────────┘
```

**Probe families (all keyless, all public):**

1. **Status-code probes** — `GET` the public profile URL. `200` + real profile signal → EXISTS · `404` → NOT FOUND · walls/errors → UNKNOWN.
2. **Keyless JSON signals** — public endpoints that answer without credentials (Reddit `about.json`, Duolingo user lookup, Keybase, GitHub public-email search).
3. **Hash lookups** — email checks via Gravatar/Libravatar **MD5 hashes**; the raw address is never transmitted to those surfaces, and evidence URLs are redacted.

---

## 📊 Live Coverage

Numbers served live from `GET /api/health`:

| Metric | Value |
|---|---|
| Registry | **330 registered · 232 enabled** |
| Username surfaces | **277** |
| Email checks | **23** (keyless/hash only) |
| Phone checks | **13** |
| Categories | **18** |
| Pivot engine | **enabled** |
| Average scan time | **~4.0 s** |
| Scan API uptime | **100%** |

> Email and phone coverage is *deliberately narrower* than username coverage — most platforms intentionally never reveal whether an email or phone is registered. That is a privacy feature, and we respect it. See [Coverage honesty](https://osint-web-zv8d.arcada.app/docs).

---

## 🚀 Quick Start

```bash
# 1 · Clone the repository
git clone https://github.com/muhammadtalha3893/OSINT-WEB.git
cd OSINT-WEB

# 2 · Install dependencies
npm install

# 3 · Configure (never commit .env)
cp .env.example .env
#    → edit .env and set VITE_API_BASE to a live API deployment

# 4 · Run the dev server
npm run dev
```

Then open **`http://localhost:5173`**, enter **your own** identity, pass the consent gate, and watch results stream.

**Available scripts:** `npm run dev` (development) · `npm run build` (type-check + production build) · `npm run preview` (preview the build) · `npm run lint` (ESLint)

**Requirements:** Node.js ≥ 18 · no external API keys required for read endpoints

> **📦 Note — this repository is the OSINT-WEB frontend** (React 19 + Vite + TypeScript + Tailwind). The scan-engine API (`/api/scans`, `/api/scan-stream`, `/api/health`, …) is served by the backend deployment. Point `VITE_API_BASE` in `.env` at a running instance (e.g. the live demo) or your own backend.

---

## 🌐 API Reference

All endpoints are relative to the deployment. JSON over HTTPS, CORS-enabled.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Live registry count, coverage, scans today, avg duration, uptime, version. |
| `GET` | `/api/adapters` | Full adapter registry with verification status and latest real verdict. |
| `POST` | `/api/scans` | Create a scan. Requires `identity_type`, `identity_value`, `consent: true`, `consent_version`, `requester`. Returns **400** without consent. |
| `GET` | `/api/scan-stream?id=` | SSE stream: `meta` → `result` (per adapter) → `done`. Persists every result. |
| `GET` | `/api/scans?id=` | Scan report (identity masked). Without `id`: latest 60 runs for the audit log. |
| `GET` | `/api/monitors` | Consent-backed watchlist (masked). |
| `GET` | `/api/opt-outs` | Opt-out registry status and request logging. |
| `POST` | `/api/contact` | Contact messages (general, security, adapter-removal, sales, data-deletion). |

**Example — consented scan:**

```bash
curl -X POST /api/scans \
  -H 'Content-Type: application/json' \
  -d '{
    "identity_type": "username",
    "identity_value": "sample_user_q7x9",
    "consent": true,
    "consent_version": "v1.2-2026-11",
    "requester": "your-audit-reference"
  }'
# → 201 { "id": "<scan id>", "status": "queued", ... }

curl -N "/api/scan-stream?id=<scan id>"
# event: meta   → { "total": <adapter count> }
# event: result → { "site": "GitHub", "verdict": "EXISTS", ... }
# event: done   → { "status": "completed", "EXISTS": n, ... }
```

**Limits:** 15 scans/hour per requester · 1 request per adapter per scan · 3.5s per-probe timeout · 14 concurrent probes · 50s total budget (Quick mode; Full mode extends to 120s).

---

## 📖 Verdict Semantics

Three verdicts only. **UNKNOWN is a first-class, honest outcome** — it is never silently converted into EXISTS.

| Verdict | Meaning |
|---|---|
| ✅ **EXISTS** | A positive signal was confirmed — HTTP 200 with a genuine profile, absence marker *not* present, or a keyless JSON signal found. |
| ❌ **NOT FOUND** | The site itself said the account is absent — 404/410, absence marker found, or explicitly empty signal. |
| ⚠️ **UNKNOWN** | Timeout, rate limit, bot wall, auth wall, ambiguous SPA, server error, or no public endpoint — always with a reason code (`blocked_403`, `rate_limited`, `ambiguous_surface`, `no_public_endpoint`, …). |

Full reason-code table: **[osint-web.arcada.app/docs#verdicts](https://osint-web-zv8d.arcada.app/docs)**

---

## 🔒 Ethics & Responsible Use

This project exists to help people **shrink** footprints, not expose them. These limits are enforced in server code, not just described:

- ❌ **No passwords** — never asked for, accepted, stored, or transmitted.
- ❌ **No credential attacks** — no guessing, stuffing, spraying, or token replay.
- ❌ **No OTP/SMS dispatch** — a scan never triggers a message to any phone.
- ❌ **No CAPTCHA or bot-wall bypass.**
- ❌ **No crawling** — one request per surface, then we stop.
- ✅ **Consent first** — every scan stores who attested, what, when, and the consent version.
- ✅ **Politeness** — per-domain concurrency 1, global cap, robots.txt honored, backoff on 429, per-adapter kill switch.
- ✅ **Opt-out** — sites can delist from the registry; individuals get direct links to every platform's own deletion controls.

📖 Full policy: **[/ethics](https://osint-web-zv8d.arcada.app/ethics)** · **[/privacy](https://osint-web-zv8d.arcada.app/privacy)** · **[/terms](https://osint-web-zv8d.arcada.app/terms)**

---

## 🗺️ Roadmap

- [ ] Browser-tier fallback (headless render) for JS-only profile surfaces
- [ ] Watchlist auto-rescan with drift alerts
- [ ] Adapter health dashboard with public status page
- [ ] Multi-identity batch mode for team audits
- [ ] i18n (Urdu, Arabic, Spanish)

---

## 🤝 Contributing

New adapters are the lifeblood of the registry. To contribute an adapter:

1. It must be a **keyless, public** surface — no login required to check.
2. Provide the `url_template` **plus** a positive and negative test result.
3. Include the site's `opt_out_url` and deletion instructions.
4. Open a PR with the verification evidence attached.

Bug reports and security disclosures: use the **[contact form](https://osint-web-zv8d.arcada.app/contact)** with subject `security`.

---

## ⚠️ Disclaimer

OSINT-WEB is an **information tool**. It does not grant access to any account and cannot bypass authentication or anti-bot controls. Results are generated from third-party public responses and may be incomplete, stale, or ambiguous — **a positive signal is evidence, not proof**. Scanning an identity that is not yours, without a lawful basis, may violate data protection law (GDPR, PECR, and local equivalents). The responsibility for that basis lies with the operator of the scan.

---

## 📄 License

Licensed under the **[Apache License 2.0](LICENSE)**.

---

<div align="center">

**[Live Demo](https://osint-web-zv8d.arcada.app)** · **[Docs](https://osint-web-zv8d.arcada.app/docs)** · **[Ethics](https://osint-web-zv8d.arcada.app/ethics)** · **[Opt-Out Registry](https://osint-web-zv8d.arcada.app/opt-out)** · **[Contact](https://osint-web-zv8d.arcada.app/contact)**

*Consent-gated OSINT · No credential attacks ever · © 2026 OSINT-WEB*

</div>
