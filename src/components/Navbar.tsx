import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Radar, Menu, X, ScanLine } from 'lucide-react';

const LINKS = [
  { to: '/adapters', label: 'Adapters' },
  { to: '/docs', label: 'Docs' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/audit', label: 'Audit' },
  { to: '/status', label: 'Status' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-neon/40 bg-neon/10">
            <Radar className="h-4.5 w-4.5 text-neon" />
          </span>
          <span className="truncate font-display text-lg font-bold tracking-tight text-bright">
            OSINT<span className="text-neon">-</span>WEB
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded px-3 py-2 text-sm transition ${isActive ? 'text-neon' : 'text-fog hover:bg-panel2 hover:text-bright'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/scan"
            className="btn-neon hidden items-center gap-2 rounded-md px-4 py-2 font-display text-sm font-semibold sm:inline-flex"
          >
            <ScanLine className="h-4 w-4" />
            Start a scan
          </Link>
          <button
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line text-fog lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line/70 bg-ink/95 px-4 pb-4 pt-2 lg:hidden">
          <nav className="flex flex-col">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`rounded px-3 py-3 text-sm ${pathname === l.to ? 'text-neon' : 'text-fog'}`}
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/scan"
              onClick={() => setOpen(false)}
              className="btn-neon mt-2 inline-flex items-center justify-center gap-2 rounded-md px-4 py-3 font-display text-sm font-semibold"
            >
              <ScanLine className="h-4 w-4" />
              Start a scan
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
