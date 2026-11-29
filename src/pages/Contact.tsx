import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { postJSON } from '../lib/api';
import { SectionTag } from '../components/ui';

const TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'security', label: 'Security report' },
  { value: 'adapter-removal', label: 'Adapter removal request (site operators)' },
  { value: 'sales', label: 'Sales & team plans' },
  { value: 'press', label: 'Press' },
  { value: 'data-deletion', label: 'Delete my scan data' },
];

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ reference: number } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const submit = async () => {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errs.email = 'Enter a valid email.';
    if (message.trim().length < 10) errs.message = 'Message must be at least 10 characters.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    setApiError(null);
    try {
      const res = await postJSON<{ ok: boolean; reference: number }>('/api/contact', {
        name: name.trim(), email: email.trim(), topic, message: message.trim(),
      });
      setSent({ reference: res.reference });
    } catch (e) {
      setApiError(e instanceof Error ? e.message : 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <SectionTag tone="inf">Company</SectionTag>
      <h1 className="mt-4 font-display text-3xl font-bold text-bright sm:text-4xl">Contact</h1>
      <p className="mt-2 text-mute">Security reports, adapter removal requests, team plans, data deletion — messages are stored and reviewed. This deployment does not send outbound email.</p>

      {sent ? (
        <div className="panel panel-glow mt-8 rounded-xl p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-neon" />
          <h2 className="mt-3 font-display text-xl font-bold text-bright">Message received</h2>
          <p className="mt-2 text-sm text-mute">Reference <span className="font-mono text-neon">#{sent.reference}</span>. Keep it for follow-up. Security and adapter-removal requests are prioritized.</p>
          <button onClick={() => { setSent(null); setName(''); setEmail(''); setMessage(''); setTopic('general'); }} className="mt-5 rounded border border-line px-4 py-2 text-sm text-fog hover:text-bright">Send another</button>
        </div>
      ) : (
        <div className="panel mt-8 flex flex-col gap-4 rounded-xl p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="mono-label text-mute">Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={`rounded border bg-ink px-3 py-2.5 text-sm text-fog outline-none ${errors.name ? 'border-danger/60' : 'border-line focus:border-neon/50'}`} />
              {errors.name && <span className="text-xs text-danger">{errors.name}</span>}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="mono-label text-mute">Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`rounded border bg-ink px-3 py-2.5 text-sm text-fog outline-none ${errors.email ? 'border-danger/60' : 'border-line focus:border-neon/50'}`} />
              {errors.email && <span className="text-xs text-danger">{errors.email}</span>}
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="mono-label text-mute">Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded border border-line bg-ink px-3 py-2.5 text-sm text-fog outline-none focus:border-neon/50">
              {TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="mono-label text-mute">Message</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} className={`rounded border bg-ink px-3 py-2.5 text-sm text-fog outline-none ${errors.message ? 'border-danger/60' : 'border-line focus:border-neon/50'}`} />
            {errors.message && <span className="text-xs text-danger">{errors.message}</span>}
          </label>
          {apiError && <p className="text-sm text-danger">{apiError}</p>}
          <button onClick={submit} disabled={sending} className="btn-neon inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 font-display text-sm font-semibold">
            <Send className="h-4 w-4" /> {sending ? 'Sending…' : 'Send message'}
          </button>
        </div>
      )}
    </div>
  );
}
