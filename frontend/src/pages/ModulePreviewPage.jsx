import { Database, GitBranch, Layers, Shield, Sparkles } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { IntentGauge } from '../components/ui/IntentGauge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

const MODULE_PIPELINE = [
  { id: 'M0', name: 'Foundation & 9-Collection Schema', branch: 'feat/module-0-foundation', status: 'Done' },
  { id: 'M1', name: 'Authentication & RBAC Users', branch: 'feat/module-1-auth-users', status: 'Done' },
  { id: 'M2', name: 'Company & Account Intelligence', branch: 'feat/module-2-companies', status: 'Done' },
  { id: 'M3', name: 'Contacts & 7-Stage Leads Pipeline', branch: 'feat/module-3-contacts-leads', status: 'Done' },
  { id: 'M4', name: 'AureliaERP Demo & Activity Tracking', branch: 'feat/module-4-activity-tracking', status: 'Done' },
  { id: 'M5', name: 'Buying Intent Scoring Engine', branch: 'feat/module-5-intent-scoring', status: 'Done' },
  { id: 'M6', name: 'Targeted Marketing Campaigns', branch: 'feat/module-6-campaigns', status: 'Done' },
  { id: 'M7', name: 'Aggregation Analytics Dashboard', branch: 'feat/module-7-analytics-dashboard', status: 'Done' },
  { id: 'M8', name: 'Tasks & Real-Time Socket.IO Alerts', branch: 'feat/module-8-tasks-notifications', status: 'Done' },
  { id: 'M9', name: 'AI Extensions, Postman & Final Docs', branch: 'feat/module-9-ai-polish-docs', status: 'Active' },
];

const SAMPLE_ACCOUNTS = [
  { name: 'Zaveri Heritage Jewels', city: 'Mumbai, IN', size: 'Large', score: 85 },
  { name: 'Kundan Gold Craft LLP', city: 'Jaipur, IN', size: 'Medium', score: 55 },
  { name: 'Solitaire Vault Retail', city: 'Surat, IN', size: 'Small', score: 25 },
];

export function ModulePreviewPage({ apiStatus, loading, sectionTitle }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero Banner */}
      <div className="atelier-grid-bg rounded-2xl border border-[#E4E1D8] bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="gold" mono>
                MODULE 6 · CAMPAIGNS
              </Badge>
              <Badge tone={apiStatus?.connected ? 'emerald' : 'amber'} mono>
                {apiStatus?.connected ? 'API + MONGODB LIVE' : 'CONNECTING'}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111318] sm:text-3xl">
              {sectionTitle || 'MarketPulse Revenue Intelligence'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5B616E]">
              Account-based sales &amp; marketing intelligence built for the Jewellery ERP market.
              Database schemas, error middleware, design tokens, and module branch architecture are
              initialized and verified.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E4E1D8] bg-[#FAF9F6] p-3.5 text-center sm:min-w-[300px]">
            <div>
              <div className="font-mono text-lg font-semibold tabular-nums text-[#111318]">
                {apiStatus?.collectionsConfigured ?? 9}
              </div>
              <div className="text-[11px] text-[#5B616E]">Collections</div>
            </div>
            <div className="border-x border-[#E4E1D8]">
              <div className="font-mono text-lg font-semibold tabular-nums text-[#B47B2B]">4</div>
              <div className="text-[11px] text-[#5B616E]">RBAC Roles</div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold tabular-nums text-[#0F766E]">9</div>
              <div className="text-[11px] text-[#5B616E]">Modules</div>
            </div>
          </div>
        </div>
      </div>

      {/* System Telemetry + Design Preview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card
          className="lg:col-span-5"
          title="Backend & MongoDB Diagnostics"
          subtitle="Live verification from GET /api/health"
          action={<Database className="h-4 w-4 text-[#B47B2B]" />}
        >
          {loading ? (
            <LoadingSpinner label="Pinging MarketPulse API..." />
          ) : (
            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#F0EEE8] pb-2.5">
                <dt className="text-[#5B616E]">Service</dt>
                <dd className="font-mono font-medium text-[#111318]">
                  {apiStatus?.service || 'Offline'}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F0EEE8] pb-2.5">
                <dt className="text-[#5B616E]">MongoDB State</dt>
                <dd>
                  <Badge tone={apiStatus?.database?.status === 'connected' ? 'emerald' : 'crimson'} mono>
                    {apiStatus?.database?.status || 'unreachable'}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F0EEE8] pb-2.5">
                <dt className="text-[#5B616E]">Database Name</dt>
                <dd className="font-mono text-[#111318]">{apiStatus?.database?.name || '—'}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5B616E]">Active Branch</dt>
                <dd className="inline-flex items-center gap-1 font-mono text-[#B47B2B]">
                  <GitBranch className="h-3.5 w-3.5" />
                  feat/module-6-campaigns
                </dd>
              </div>
            </dl>
          )}
        </Card>

        <Card
          className="lg:col-span-7"
          title="Intent Telemetry Component Preview"
          subtitle="Design tokens & segmented 0–100 intent gauges (wired to live DB in Modules 2–5)"
          action={<Sparkles className="h-4 w-4 text-[#B47B2B]" />}
        >
          <div className="divide-y divide-[#F0EEE8]">
            {SAMPLE_ACCOUNTS.map((acc) => (
              <div key={acc.name} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <div className="text-sm font-semibold text-[#111318]">{acc.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-[#5B616E]">
                    <span>{acc.city}</span>
                    <span>·</span>
                    <span className="font-mono">{acc.size}</span>
                  </div>
                </div>
                <IntentGauge score={acc.score} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Module Delivery Roadmap */}
      <Card
        title="Module-by-Module Git Branch Roadmap"
        subtitle="Each module is implemented, tested, and pushed on its own Git branch"
        action={
          <div className="flex items-center gap-1.5 text-xs text-[#5B616E]">
            <Layers className="h-3.5 w-3.5 text-[#B47B2B]" />
            <span>Sequential Delivery</span>
          </div>
        }
        noPadding
      >
        <div className="divide-y divide-[#F0EEE8]">
          {MODULE_PIPELINE.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-[#FAF9F6]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-8 items-center justify-center rounded bg-[#F0EEE8] font-mono text-[11px] font-semibold text-[#111318]">
                  {mod.id}
                </span>
                <span className="font-medium text-[#111318]">{mod.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <code className="rounded bg-[#F7F6F2] px-2 py-0.5 font-mono text-[11px] text-[#5B616E]">
                  {mod.branch}
                </code>
                <Badge tone={mod.status === 'Active' ? 'emerald' : mod.status === 'Done' ? 'gold' : 'neutral'}>
                  {mod.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex items-center justify-between rounded-xl border border-[#E4E1D8] bg-white px-5 py-3 text-xs text-[#5B616E]">
        <span className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#0F766E]" />
          All 9 Mongoose schemas, ER documentation, and security middleware are configured.
        </span>
        <span className="font-mono">Ready for Module 1</span>
      </div>
    </div>
  );
}
