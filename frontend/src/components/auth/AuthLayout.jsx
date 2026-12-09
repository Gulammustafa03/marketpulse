import { Gem } from 'lucide-react';
import { IntentGauge } from '../ui/IntentGauge';
import { Badge } from '../ui/Badge';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-[#F7F6F2] lg:grid-cols-12">
      {/* Left Brand & Intelligence Narrative Panel */}
      <div className="relative hidden flex-col justify-between bg-[#111318] p-10 text-white lg:col-span-5 lg:flex">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B47B2B] text-white">
              <Gem className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight">MarketPulse</div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#9CA3AF]">
                B2B Revenue Intelligence
              </div>
            </div>
          </div>

          <div className="mt-14 space-y-4">
            <Badge tone="gold" mono>
              JEWELLERY ERP VERTICAL
            </Badge>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
              Identify high-intent jewellery accounts before your competitors do.
            </h1>
            <p className="text-sm leading-relaxed text-[#A8AEB9]">
              Centralize manufacturers, wholesalers, and retail chains, capture live ERP product
              telemetry, and prioritize every sales conversation by real buying intent.
            </p>
          </div>
        </div>

        {/* Live Telemetry Aesthetic Card */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono uppercase tracking-wider text-[#9CA3AF]">
              Account Signal Preview
            </span>
            <span className="font-mono text-[#6EE7B7]">+30 CONTACT ENQUIRY</span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-white">ABC Jewellery Pvt. Ltd.</div>
              <div className="text-xs text-[#9CA3AF]">Mumbai · Large Enterprise</div>
            </div>
            <div className="rounded-lg bg-white px-3 py-1.5">
              <IntentGauge score={80} showLabel={false} compact />
            </div>
          </div>
          <div className="border-t border-white/10 pt-3 font-mono text-[11px] text-[#9CA3AF]">
            Build. Analyze. Prioritize. Convert.
          </div>
        </div>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B47B2B] text-white">
              <Gem className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold text-[#111318]">MarketPulse</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#111318]">{title}</h2>
            <p className="mt-1 text-sm text-[#5B616E]">{subtitle}</p>
          </div>

          <div className="rounded-2xl border border-[#E4E1D8] bg-white p-6 shadow-[0_1px_3px_rgba(17,19,24,0.05)] sm:p-7">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
