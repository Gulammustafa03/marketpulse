import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowLeft, Gem, Radio, RefreshCw } from 'lucide-react';
import { useAurelia } from './AureliaContext';

const DEMO_NAV = [
  { to: '/erp-demo', label: 'Home', end: true },
  { to: '/erp-demo/product', label: 'Product' },
  { to: '/erp-demo/pricing', label: 'Pricing' },
  { to: '/erp-demo/about', label: 'About' },
  { to: '/erp-demo/contact', label: 'Contact' },
];

export function AureliaLayout() {
  const { companies, selectedCompanyId, selectCompany, sessionId, startNewSession, lastEvent } =
    useAurelia();

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#111318]">
      {/* Simulated Visitor Identity & Live Telemetry Bar */}
      <div className="border-b border-white/10 bg-[#111318] px-4 py-2.5 text-xs text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#E3BA78]">
              <Radio className="h-3.5 w-3.5 animate-pulse text-[#34D399]" />
              Visitor Simulator
            </span>
            <select
              aria-label="Simulated visitor company"
              value={selectedCompanyId}
              onChange={(e) => selectCompany(e.target.value)}
              className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs text-white focus:border-[#B47B2B] focus:outline-none"
            >
              {companies.length === 0 && <option value="">Loading companies...</option>}
              {companies.map((c) => (
                <option key={c._id} value={c._id} className="text-[#111318]">
                  {c.name} ({c.location})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={startNewSession}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 font-mono text-[11px] text-[#D1D5DB] hover:bg-white/10 hover:text-white cursor-pointer"
              title="Start a new session ID to simulate a returning visit"
            >
              <RefreshCw className="h-3 w-3" />
              New Session ({sessionId.slice(0, 11)})
            </button>
          </div>

          <div className="flex items-center gap-3">
            {lastEvent && (
              <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300 md:inline-flex">
                Tracked: {lastEvent.eventType}
                {lastEvent.repeatDetected ? ' + REPEATED_VISIT' : ''}
                {lastEvent.intentScore !== undefined ? ` · Score ${lastEvent.intentScore}/100` : ''}
              </span>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#B47B2B] px-3 py-1 font-medium text-white hover:bg-[#9D6A23]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              MarketPulse CRM
            </Link>
          </div>
        </div>
      </div>

      {/* AureliaERP Site Header */}
      <header className="sticky top-0 z-20 border-b border-[#E7E2D6] bg-[#FBF9F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/erp-demo" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#111318] text-[#E3BA78]">
              <Gem className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#111318]">AureliaERP</span>
              <span className="ml-2 hidden rounded border border-[#E7E2D6] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#8E5D1A] sm:inline">
                JEWELLERY SUITE
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {DEMO_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#111318] text-white'
                      : 'text-[#5B616E] hover:bg-[#EFECE4] hover:text-[#111318]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-[#E7E2D6] bg-white py-8 text-xs text-[#5B616E]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>AureliaERP · Demonstration Jewellery ERP Vendor Website</span>
          <span className="font-mono text-[11px]">
            Telemetry connected to MarketPulse Activity Ingestion
          </span>
        </div>
      </footer>
    </div>
  );
}
