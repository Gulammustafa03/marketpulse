import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Building2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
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
import { EmptyState } from '../components/ui/EmptyState';
import { CompanyFormModal } from '../components/companies/CompanyFormModal';
import { ContactFormModal } from '../components/contacts/ContactFormModal';
import { LeadFormModal } from '../components/leads/LeadFormModal';
import { formatCurrencyCompact, formatDateShort } from '../utils/formatters';

export function CompanyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canEdit = hasRole('Admin', 'Sales Manager', 'Sales Representative');
  const canAssign = hasRole('Admin', 'Sales Manager');

  const [company, setCompany] = useState(null);
  const [counts, setCounts] = useState({ contactsCount: 0, leadsCount: 0, activitiesCount: 0 });
  const [contacts, setContacts] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activities, setActivities] = useState([]);
  const [reps, setReps] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const loadCompany = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [companyRes, contactsRes, leadsRes, activitiesRes] = await Promise.all([
        api.get(`/companies/${id}`),
        api.get('/contacts', { params: { companyId: id, limit: 50 } }),
        hasRole('Admin', 'Sales Manager', 'Sales Representative')
          ? api.get('/leads', { params: { companyId: id, limit: 50 } })
          : Promise.resolve({ data: { leads: [] } }),
        api.get('/activities', { params: { companyId: id, limit: 50 } }),
      ]);
      setCompany(companyRes.data.company);
      setCounts(companyRes.data.counts || { contactsCount: 0, leadsCount: 0, activitiesCount: 0 });
      setContacts(contactsRes.data.contacts || []);
      setLeads(leadsRes.data.leads || []);
      setActivities(activitiesRes.data.activities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, hasRole]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  useEffect(() => {
    if (!canAssign) return;
    api
      .get('/users', { params: { role: 'Sales Representative', limit: 50 } })
      .then((res) => setReps(res.data.users || []))
      .catch(() => {});
  }, [canAssign]);

  const handleUpdateCompany = async (payload) => {
    const res = await api.put(`/companies/${id}`, payload);
    setCompany(res.data.company);
  };

  const handleCreateContact = async (payload) => {
    await api.post('/contacts', payload);
    loadCompany();
  };

  const handleCreateLead = async (payload) => {
    await api.post('/leads', payload);
    loadCompany();
  };

  const handleRecalculateIntent = async () => {
    setRecalculating(true);
    try {
      await api.post(`/companies/${id}/recalculate-intent`);
      await loadCompany();
    } catch (err) {
      setError(err.message);
    } finally {
      setRecalculating(false);
    }
  };

  const handleGenerateSummary = async () => {
    setAiLoading(true);
    setError('');
    try {
      const res = await api.post(`/ai/account-summary/${id}`);
      setAiSummary(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading company intelligence dossier..." />;
  }

  if (error || !company) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Button variant="outline" onClick={() => navigate('/companies')}>
          <ArrowLeft className="h-4 w-4" />
          Back to Companies
        </Button>
        <AlertBanner type="error" message={error || 'Company not found.'} />
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'contacts', label: `Contacts (${contacts.length})`, icon: Users },
    { id: 'leads', label: `Leads (${leads.length})`, icon: Target },
    { id: 'timeline', label: `Activity Timeline (${activities.length})`, icon: Activity },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/companies"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B616E] hover:text-[#111318]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Companies
        </Link>
        {canEdit && (
          <Button size="sm" variant="outline" onClick={() => setCompanyModalOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit Account
          </Button>
        )}
      </div>

      {/* Executive Account Header */}
      <Card>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#111318]">{company.name}</h1>
              <Badge tone={company.status === 'Customer' ? 'emerald' : 'gold'}>
                {company.status}
              </Badge>
              {company.isArchived && <Badge tone="neutral">Archived</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B616E]">
              <span>{company.industry}</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#B47B2B]" />
                {company.location}
              </span>
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[#111318] hover:text-[#B47B2B]"
                >
                  <Globe className="h-3.5 w-3.5" />
                  {company.website.replace(/^https?:\/\//, '')}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E4E1D8] bg-[#FAF9F6] px-5 py-3.5">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#5B616E]">
              Buying Intent Score
            </div>
            <IntentGauge score={company.intentScore} />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[#EFECE4] pt-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111318] text-white'
                    : 'bg-[#F7F6F2] text-[#5B616E] hover:bg-[#EFECE4] hover:text-[#111318]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <Card
            title="AI Account Intelligence Summary"
            subtitle="Synthesizes website telemetry, stakeholder coverage, and pipeline signals"
            action={
              <Button size="sm" variant="gold" disabled={aiLoading} onClick={handleGenerateSummary}>
                <Sparkles className="h-3.5 w-3.5" />
                {aiLoading ? 'Analyzing...' : aiSummary ? 'Refresh AI Summary' : 'Generate AI Summary'}
              </Button>
            }
          >
            {aiSummary ? (
              <div className="space-y-2 text-xs leading-relaxed text-[#111318]">
                <p>{aiSummary.summary}</p>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#5B616E]">
                  Engine: {aiSummary.provider} · Score {aiSummary.intentScore}/100 ({aiSummary.intentTier})
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#5B616E]">
                Click <span className="font-semibold text-[#111318]">Generate AI Summary</span> for an instant briefing on {company.name}&apos;s buying readiness and next recommended action.
              </p>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7" title="Firmographics & Account Ownership">
            <dl className="grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-lg border border-[#F0EEE8] bg-[#FAF9F6] p-3.5">
                <dt className="text-[#5B616E]">Annual Revenue</dt>
                <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-[#111318]">
                  {formatCurrencyCompact(company.annualRevenue)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#F0EEE8] bg-[#FAF9F6] p-3.5">
                <dt className="text-[#5B616E]">Employee Strength</dt>
                <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-[#111318]">
                  {company.employeeCount} ({company.companySize})
                </dd>
              </div>
              <div className="rounded-lg border border-[#F0EEE8] bg-[#FAF9F6] p-3.5">
                <dt className="text-[#5B616E]">Assigned Representative</dt>
                <dd className="mt-1 font-medium text-[#111318]">
                  {company.assignedTo ? `${company.assignedTo.name}` : 'Unassigned'}
                </dd>
              </div>
              <div className="rounded-lg border border-[#F0EEE8] bg-[#FAF9F6] p-3.5">
                <dt className="text-[#5B616E]">Account Created</dt>
                <dd className="mt-1 font-mono text-[#111318]">
                  {formatDateShort(company.createdAt)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card
            className="lg:col-span-5"
            title="Buying Intent Score Breakdown"
            subtitle="Calculated on backend (+5/+10/+20/+15/+30/+10), capped at 100"
            action={
              canAssign && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={recalculating}
                  onClick={handleRecalculateIntent}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? 'animate-spin' : ''}`} />
                  Recalculate
                </Button>
              )
            }
          >
            <div className="space-y-3 text-xs">
              {[
                ['Homepage Visit (+5)', company.scoreBreakdown?.homepageVisit || 0],
                ['Product Page Visit (+10)', company.scoreBreakdown?.productVisit || 0],
                ['Pricing Page Visit (+20)', company.scoreBreakdown?.pricingVisit || 0],
                ['Brochure Download (+15)', company.scoreBreakdown?.brochureDownload || 0],
                ['Contact Form Enquiry (+30)', company.scoreBreakdown?.contactForm || 0],
                ['Repeated Visits (+10)', company.scoreBreakdown?.repeatedVisit || 0],
              ].map(([label, pts]) => {
                const widthPct = Math.min(100, pts);
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#5B616E]">{label}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#111318]">
                        +{pts} pts
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0EEE8]">
                      <div
                        className="h-full rounded-full bg-[#B47B2B] transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="mt-2 flex items-center justify-between border-t border-[#EFECE4] pt-2.5 text-[11px] text-[#5B616E]">
                <span>Tier Rules: 0–39 Low · 40–69 Medium · 70–100 High</span>
                <span className="font-mono font-semibold text-[#111318]">
                  Score: {company.intentScore}/100
                </span>
              </div>
            </div>
          </Card>
          </div>
        </div>
      )}

      {activeTab === 'contacts' && (
        <Card
          title="Key Stakeholders"
          subtitle={`Contacts associated with ${company.name}`}
          action={
            canEdit && (
              <Button size="sm" onClick={() => setContactModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Contact
              </Button>
            )
          }
        >
          {contacts.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No contacts recorded"
              description="Add the CEO, IT Manager, or Marketing decision makers for this company."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {contacts.map((ct) => (
                <div
                  key={ct._id}
                  className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#111318]">
                      {ct.firstName} {ct.lastName}
                    </span>
                    {ct.isPrimary && <Badge tone="gold">Primary</Badge>}
                  </div>
                  <div className="mt-0.5 text-[#5B616E]">{ct.designation}</div>
                  <div className="mt-3 space-y-1 font-mono text-[11px] text-[#3F4450]">
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3 w-3 text-[#B47B2B]" />
                      {ct.email}
                    </div>
                    {ct.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3 w-3 text-[#B47B2B]" />
                        {ct.phone}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'leads' && (
        <Card
          title="Account Opportunities"
          subtitle="Sales leads linked to this account"
          action={
            canEdit && (
              <Button size="sm" onClick={() => setLeadModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create Lead
              </Button>
            )
          }
        >
          {leads.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No sales leads yet"
              description="Create a pipeline opportunity to start tracking stages and follow-ups."
            />
          ) : (
            <div className="divide-y divide-[#F0EEE8]">
              {leads.map((lead) => (
                <div
                  key={lead._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#111318]">{lead.title}</div>
                    <div className="mt-0.5 text-[#5B616E]">
                      Owner: {lead.assignedTo?.name || 'Unassigned'} · Follow-up:{' '}
                      {formatDateShort(lead.nextFollowUp)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold tabular-nums">
                      {formatCurrencyCompact(lead.estimatedValue)}
                    </span>
                    <Badge tone={lead.status === 'Converted' ? 'emerald' : 'gold'}>
                      {lead.status}
                    </Badge>
                    <Link to="/leads" className="text-[#B47B2B] hover:underline">
                      Open Pipeline
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'timeline' && (
        <Card
          title="Website Visitor Activity Timeline"
          subtitle="Live telemetry captured from the AureliaERP demonstration website"
          action={
            <Link
              to="/erp-demo"
              className="rounded-lg border border-[#E4E1D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#111318] hover:border-[#B47B2B]"
            >
              Simulate Visit on AureliaERP →
            </Link>
          }
        >
          {activities.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No visitor activity recorded yet"
              description="Open the AureliaERP Demo site, select this company in the Visitor Simulator bar, and browse pages to capture events."
            />
          ) : (
            <div className="space-y-3">
              {activities.map((act) => (
                <div
                  key={act._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFECE4] bg-[#FAF9F6] px-4 py-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          act.eventType === 'CONTACT_FORM' || act.eventType === 'PRICING_VISIT'
                            ? 'emerald'
                            : act.eventType === 'BROCHURE_DOWNLOAD'
                            ? 'gold'
                            : 'neutral'
                        }
                        mono
                      >
                        {act.eventType}
                      </Badge>
                      <span className="font-mono text-[#111318]">{act.page}</span>
                      {act.pointsAwarded > 0 && (
                        <Badge tone="emerald" mono>
                          +{act.pointsAwarded} pts
                        </Badge>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-[#5B616E]">
                      Session: {act.sessionId}
                      {act.metadata && Object.keys(act.metadata).length > 0
                        ? ` · ${Object.entries(act.metadata)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' | ')}`
                        : ''}
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] text-[#5B616E]">
                    {new Date(act.occurredAt || act.createdAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <CompanyFormModal
        open={companyModalOpen}
        onClose={() => setCompanyModalOpen(false)}
        onSave={handleUpdateCompany}
        editingCompany={company}
        reps={reps}
        canAssignRep={canAssign}
      />

      <ContactFormModal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        onSave={handleCreateContact}
        companies={[company]}
        lockedCompanyId={company._id}
      />

      <LeadFormModal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        onSave={handleCreateLead}
        companies={[company]}
        reps={reps}
        canAssign={canAssign}
        lockedCompanyId={company._id}
      />
    </div>
  );
}
