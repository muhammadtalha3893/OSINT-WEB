const AUDIENCES = [
  'Individuals auditing their own footprint',
  'Fraud & risk teams',
  'OSINT investigators',
  'Brand protection',
];

export default function TrustStrip() {
  return (
    <div data-testid="trust-strip" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-4 py-5 text-center">
      <span className="mono-label text-mute">Built for</span>
      {AUDIENCES.map((a, i) => (
        <span key={a} className="flex items-center gap-x-3">
          {i > 0 && (
            <span aria-hidden="true" data-strip-sep className="select-none text-base font-bold text-neon/80">
              ·
            </span>
          )}
          <span className="text-sm text-fog">{a}</span>
        </span>
      ))}
    </div>
  );
}
