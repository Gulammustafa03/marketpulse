import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  Flame,
  IndianRupee,
  Megaphone,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { IntentGauge } from '../components/ui/IntentGauge';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { formatCurrencyCompact } from '../utils/formatters';

const ATELIER_PALETTE = ['#111318', '#B47B2B', '#0F766E', '#D97706', '#5B616E', '#8E5D1A'];

function AtelierTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-[#E4E1D8] bg-white px-3 py-2 text-xs shadow-md">
      {label && <div className="mb-1 font-semibold text-[#111318]">{label}</div>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 font-mono">
          <span className="text-[#5B616E]">{entry.name}:</span>
          <span className="font-semibold text-[#111318]">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assistantQuestion, setAssistantQuestion] = useState('Which companies should I contact today?');
  const [assistantReply, setAssistantReply] = useState(null);
  const [assistantLoading, setAssistantLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const askAssistant = async (e) => {
    e?.preventDefault();
    if (!assistantQuestion.trim()) return;
    setAssistantLoading(true);
    try {
      const res = await api.post('/ai/sales-assistant', { question: assistantQuestion.trim() });
      setAssistantReply(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAssistantLoading(false);
    }
  };

  if (loading && !data) {
    return <LoadingSpinner label="Aggregating MongoDB revenue intelligence..." />;
  }

  const metrics = data?.metrics || {};
  const charts = data?.charts || {};
  const isMarketing = user?.role === 'Marketing Manager';
  const isSalesRep = user?.role === 'Sales Representative';

  const kpiCards = [
    {
      label: 'Total Companies',
      value: metrics.totalCompanies ?? 0,
      icon: Building2,
      tone: 'text-[#111318]',
    },
    {
      label: 'Total Contacts',
      value: metrics.totalContacts ?? 0,
      icon: Users,
      tone: 'text-[#111318]',
    },
    {
      label: 'Total Leads',
      value: isMarketing ? '—' : metrics.totalLeads ?? 0,
      icon: Target,
      tone: 'text-[#111318]',
    },
    {
      label: 'High Intent Accounts',
      value: metrics.highIntentAccounts ?? 0,
      icon: Flame,
      tone: 'text-[#0F766E]',
    },
    {
      label: 'Active Campaigns',
      value: isSalesRep ? '—' : metrics.activeCampaigns ?? 0,
      icon: Megaphone,
      tone: 'text-[#B47B2B]',
    },
    {
      label: 'Converted Leads',
      value: isMarketing ? '—' : metrics.convertedLeads ?? 0,
      icon: Trophy,
      tone: 'text-[#0F766E]',
    },
    {
      label: 'Conversion Rate',
      value: isMarketing ? '—' : `${metrics.conversionRate ?? 0}%`,
      icon: TrendingUp,
      tone: 'text-[#0F766E]',
    },
    {
      label: 'Revenue Pipeline',
      value: isMarketing ? '—' : formatCurrencyCompact(metrics.revenuePipeline ?? 0),
      icon: IndianRupee,
      tone: 'text-[#B47B2B]',
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Executive Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">
              Executive Intelligence Dashboard
            </h1>
            <Badge tone="gold" mono>
              {user?.role?.toUpperCase()} VIEW
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Live MongoDB aggregation telemetry across accounts, buying intent, campaigns, and sales pipeline.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={loadAnalytics} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      {/* AI Sales Assistant */}
      <Card
        title="MarketPulse AI Sales Assistant"
        subtitle="Ask for account prioritization, follow-up recommendations, or late-stage deal focus"
        action={<Sparkles className="h-4 w-4 text-[#B47B2B]" />}
      >
        <form onSubmit={askAssistant} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={assistantQuestion}
            onChange={(e) => setAssistantQuestion(e.target.value)}
            placeholder="Which companies should I contact today?"
            className="min-w-[240px] flex-1 rounded-lg border border-[#E4E1D8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#111318] focus:border-[#B47B2B] focus:outline-none"
          />
          <Button type="submit" size="sm" variant="gold" disabled={assistantLoading}>
            <Send className="h-3.5 w-3.5" />
            {assistantLoading ? 'Analyzing...' : 'Ask Assistant'}
          </Button>
        </form>
        {assistantReply && (
          <div className="mt-3 whitespace-pre-line rounded-xl border border-[#E8D5B5] bg-[#FAF9F6] p-4 text-xs leading-relaxed text-[#111318]">
            {assistantReply.answer}
          </div>
        )}
      </Card>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {/* 8 Required KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#5B616E]">
                    {kpi.label}
                  </div>
                  <div className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${kpi.tone}`}>
                    {kpi.value}
                  </div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EFECE4] bg-[#FAF9F6] text-[#B47B2B]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts Row 1: Leads by Status + Companies by Industry */}
      <div className="grid gap-6 lg:grid-cols-12">
        {!isMarketing && (
          <Card
            className="lg:col-span-7"
            title="Leads by Pipeline Stage"
            subtitle="Distribution of opportunities across the 7 sales stages"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.leadsByStatus || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <Tooltip content={<AtelierTooltip />} />
                  <Bar dataKey="count" name="Leads" fill="#111318" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        <Card
          className={isMarketing ? 'lg:col-span-12' : 'lg:col-span-5'}
          title="Companies by Industry"
          subtitle="Registered accounts segmented by jewellery vertical"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.companiesByIndustry || []}
                  dataKey="count"
                  nameKey="industry"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(charts.companiesByIndustry || []).map((entry, idx) => (
                    <Cell
                      key={entry.industry}
                      fill={ATELIER_PALETTE[idx % ATELIER_PALETTE.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<AtelierTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2: Monthly Lead Generation + Campaign Performance */}
      <div className="grid gap-6 lg:grid-cols-12">
        {!isMarketing && (
          <Card
            className={isSalesRep ? 'lg:col-span-12' : 'lg:col-span-6'}
            title="Monthly Lead Generation"
            subtitle="New opportunities captured per month"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={charts.monthlyLeadGeneration || []}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="goldLeadFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B47B2B" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#B47B2B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <Tooltip content={<AtelierTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="leads"
                    name="New Leads"
                    stroke="#B47B2B"
                    strokeWidth={2}
                    fill="url(#goldLeadFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        {hasRole('Admin', 'Marketing Manager', 'Sales Manager') && (
          <Card
            className={isMarketing ? 'lg:col-span-12' : 'lg:col-span-6'}
            title="Campaign Performance"
            subtitle="Targeted accounts vs enquiries & conversions"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.campaignPerformance || []}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#5B616E' }}
                    tickFormatter={(v) => (v.length > 18 ? `${v.slice(0, 18)}…` : v)}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <Tooltip content={<AtelierTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="targetedAccounts" name="Targeted" fill="#111318" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="enquiries" name="Enquiries" fill="#B47B2B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="convertedLeads" name="Converted" fill="#0F766E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </div>

      {/* Charts Row 3: High-Intent Companies + Sales Rep Performance */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card
          className={isMarketing ? 'lg:col-span-12' : 'lg:col-span-6'}
          title="High-Intent Priority Accounts"
          subtitle="Ranked by real-time website buying intent score"
        >
          <div className="space-y-3">
            {(charts.highIntentCompanies || []).length === 0 ? (
              <p className="text-xs text-[#5B616E]">No accounts with medium/high intent yet.</p>
            ) : (
              charts.highIntentCompanies.map((co) => (
                <div
                  key={co._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0EEE8] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <Link
                      to={`/companies/${co._id}`}
                      className="font-semibold text-[#111318] hover:text-[#B47B2B] hover:underline"
                    >
                      {co.name}
                    </Link>
                    <div className="text-[11px] text-[#5B616E]">
                      {co.industry} · {co.location}
                    </div>
                  </div>
                  <IntentGauge score={co.intentScore} compact />
                </div>
              ))
            )}
          </div>
        </Card>

        {!isMarketing && (
          <Card
            className="lg:col-span-6"
            title="Sales Representative Performance"
            subtitle="Assigned opportunities vs converted deals by rep"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.salesRepPerformance || []}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B616E' }} />
                  <Tooltip content={<AtelierTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="totalLeads" name="Total Leads" fill="#111318" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="convertedLeads" name="Converted" fill="#0F766E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
