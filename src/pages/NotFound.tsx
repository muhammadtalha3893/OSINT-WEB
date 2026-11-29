import { Link } from 'react-router-dom';
import { Radar } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-24 text-center">
      <Radar className="h-12 w-12 text-neon" />
      <p className="mono-label mt-6 text-mute">404 · surface not found</p>
      <h1 className="mt-3 font-display text-3xl font-bold text-bright">This path returned NOT_FOUND</h1>
      <p className="mt-3 text-mute">An honest verdict, at least. The page you're after isn't registered here.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-neon rounded-md px-5 py-2.5 font-display text-sm font-semibold">Back to base</Link>
        <Link to="/scan" className="rounded-md border border-line2 px-5 py-2.5 text-sm text-fog hover:text-bright">Start a scan</Link>
      </div>
    </div>
  );
}
