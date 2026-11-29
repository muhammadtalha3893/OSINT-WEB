import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SectionTag } from '../components/ui';

function LegalShell({ tag, title, updated, children }: { tag: string; title: string; updated: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <SectionTag>{tag}</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">{title}</h1>
      <p className="mt-2 font-mono text-xs text-mute">Last updated {updated}</p>
      <div className="mt-8 space-y-8">{children}</div>
      <p className="mt-12 border-t border-line/60 pt-6 text-xs text-mute">
        Questions about this document? <Link to="/contact" className="text-inf hover:underline">Contact us</Link> · <Link to="/ethics" className="text-inf hover:underline">Ethics</Link> · <Link to="/privacy" className="text-inf hover:underline">Privacy</Link> · <Link to="/terms" className="text-inf hover:underline">Terms</Link>
      </p>
    </div>
  );
}

function Sec({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-xl font-semibold text-bright">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-fog">{children}</div>
    </section>
  );
}

export function EthicsPage() {
  return (
    <LegalShell tag="Trust" title="Ethics & Responsible Use" updated="29 November 2026">
      <Sec title="Why the consent gate exists">
        <p>Footprint data is personal data. OSINT-WEB is built to help people shrink their exposure and help authorized teams investigate fraud — not to surveil individuals. That is why no scan can start until the requester confirms ownership of the identifier or explicit authorization from its owner, and that confirmation (version, timestamp, requester reference) is written to an audit record before the first probe fires.</p>
      </Sec>
      <Sec title="What we never do">
        <ul className="list-disc space-y-2 pl-5">
          <li>No password attempts, credential stuffing, token replay, or session hijacking — ever.</li>
          <li><span className="font-semibold text-danger">No SMS, OTP, or messaging-app dispatch of any kind.</span> We never trigger a verification text, voice call, WhatsApp/Telegram message, or push notification. Phone checks only read public directory/listing pages; signup signals are used only where a keyless form reveals “already registered” without sending anything.</li>
          <li>No CAPTCHA solving or bot-wall bypass.</li>
          <li>No breach corpora, leaked databases, or paid people-search brokers.</li>
          <li>No private APIs, no authentication bypass, no scraping behind login walls.</li>
          <li>No harassment, stalking, doxxing, or discrimination use cases. Accounts engaged in them are terminated.</li>
          <li>No fabricated results: a blocked or ambiguous surface is UNKNOWN, never a faked EXISTS.</li>
        </ul>
      </Sec>
      <Sec title="Fair probing">
        <p>Each scan probes one request per domain at a time (global concurrency 14 Quick / 24 Full), may try up to 2 URL variants on a miss, identifies itself with a descriptive User-Agent, respects 429 responses without retrying, and stops at a fixed time budget. Email-pivot probes test a handful of derived handles. Sites that ask to be delisted are removed from the registry. All development and testing uses placeholder identifiers only — never real personal data.</p>
      </Sec>
      <Sec title="Lawful basis for third-party scans">
        <p>Investigators, fraud/risk teams, and brand-protection users must attest at the consent gate that they hold authorization or another lawful basis for each identifier they scan. OSINT-WEB is a tool operator, not a license: you remain responsible for your jurisdiction's laws.</p>
      </Sec>
      <Sec title="Reducing harm">
        <p>Identities are masked in every view and export. Evidence URLs containing raw emails or phone numbers are redacted. Every discovery links to the platform's own deletion controls via the <Link to="/opt-out" className="text-inf hover:underline">Site Opt-Out Registry</Link>, because the goal is a smaller footprint, not a bigger dossier.</p>
      </Sec>
      <Sec title="Reporting misuse">
        <p>See something abusive? Use the <Link to="/contact" className="text-inf hover:underline">contact form</Link> with topic “Security report”. We investigate and preserve the relevant audit records.</p>
      </Sec>
    </LegalShell>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell tag="Trust" title="Privacy Policy" updated="29 November 2026">
      <Sec title="What we store">
        <ul className="list-disc space-y-2 pl-5">
          <li><span className="font-semibold text-bright">Scan records:</span> identity type, the identifier itself (needed to run probes and power your watchlist), a masked display form, requester reference, consent version and timestamp, run status, and per-site results with evidence URLs.</li>
          <li><span className="font-semibold text-bright">Watchlist entries:</span> the identity, an optional label, cadence, and consent record — scoped to your browser's requester reference.</li>
          <li><span className="font-semibold text-bright">Contact & opt-out messages:</span> the name, email, and text you submit.</li>
          <li><span className="font-semibold text-bright">No accounts, no trackers:</span> this deployment has no login system, no analytics scripts, and no advertising cookies. A random requester reference is kept in your browser's local storage.</li>
        </ul>
      </Sec>
      <Sec title="What we send to third parties">
        <p>Probes send only what the public surface requires: a username in a profile URL, a phone digit string where a public form exists, or — for Gravatar/Libravatar — an MD5 hash of the normalized email, never the address itself. Keyless JSON lookups (Keybase, Duolingo, GitHub public-email search) necessarily transmit the email to those platforms; the consent gate discloses this and evidence URLs are redacted before storage.</p>
      </Sec>
      <Sec title="Masking & redaction">
        <p>Every UI view, audit listing, and export shows the masked identity. Evidence URLs that would contain a raw email or phone number are rewritten with a redaction marker before they are persisted.</p>
      </Sec>
      <Sec title="Retention & deletion">
        <p>Scan data is retained to power your audit history and watchlist. You can delete watchlist entries yourself at any time from the Audit page. To delete scan records or contact messages, use the <Link to="/contact" className="text-inf hover:underline">contact form</Link> with topic “Delete my scan data” and your requester reference or report permalink — verified requests are honored.</p>
      </Sec>
      <Sec title="No sale, no sharing">
        <p>We do not sell, rent, or share scan data with anyone. Data is stored in our managed Postgres provider and processed by our hosting provider solely to operate the service.</p>
      </Sec>
      <Sec title="Changes">
        <p>Material changes are recorded in the <Link to="/changelog" className="text-inf hover:underline">changelog</Link> with an updated date on this page.</p>
      </Sec>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell tag="Trust" title="Terms of Service" updated="29 November 2026">
      <Sec title="The service">
        <p>OSINT-WEB probes public registration/login surfaces to report whether an identifier appears to have an account, with evidence and honest uncertainty. Results are observations at a point in time, not guarantees: EXISTS can reflect a stale or parked profile, and UNKNOWN means exactly that.</p>
      </Sec>
      <Sec title="Acceptable use">
        <ul className="list-disc space-y-2 pl-5">
          <li>You may scan identifiers you own or are explicitly authorized to audit, or for which you hold another lawful basis you attest to at the consent gate.</li>
          <li>You may not use the service for stalking, harassment, doxxing, discrimination, or any unlawful purpose.</li>
          <li>You may not attempt to bypass the consent gate, falsify consent records, evade rate limits, or resell raw results as a people-search product.</li>
        </ul>
      </Sec>
      <Sec title="Consent records">
        <p>Each scan stores who / what / when / consent-version. Falsifying authorization is a material breach and may be reported to affected platforms with the preserved audit record.</p>
      </Sec>
      <Sec title="Fair use & availability">
        <p>Self-serve scanning is limited to 15 scans per hour per requester. The service is provided as-is, without warranty of availability or fitness; third-party sites may block probes at any time, which we report honestly as UNKNOWN.</p>
      </Sec>
      <Sec title="Site operators">
        <p>Operators may request adapter delisting or method correction via the <Link to="/contact" className="text-inf hover:underline">contact form</Link>. Verified requests are honored and noted in the changelog.</p>
      </Sec>
      <Sec title="Liability & termination">
        <p>To the maximum extent permitted by law, OSINT-WEB is not liable for decisions made on the basis of scan results. We may suspend or terminate access for violations of these terms or the <Link to="/ethics" className="text-inf hover:underline">Ethics policy</Link>.</p>
      </Sec>
      <Sec title="Billing">
        <p>No payment processor is connected in this deployment. Paid tiers described on the <Link to="/pricing" className="text-inf hover:underline">pricing page</Link> are arranged manually via contact; nothing is charged automatically.</p>
      </Sec>
    </LegalShell>
  );
}
