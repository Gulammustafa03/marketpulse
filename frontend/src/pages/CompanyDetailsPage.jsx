import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Building2,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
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
import { formatCurrencyCompact, formatDateShort } from '../utils/formatters';

export function CompanyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canEdit = hasRole('Admin', 'Sales Manager', 'Sales Representative');
  const canAssign = hasRole('Admin', 'Sales Manager');

  const [company, setCompany] = useState(null);
  const [counts, setCounts] = useState({ contactsCount: 0, leadsCount: 0, activitiesCount: 0 });
  const [reps, setReps] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadCompany = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/companies/${id}`);
      setCompany(res.data.company);
      setCounts(res.data.counts || { contactsCount: 0, leadsCount: 0, activitiesCount: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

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

  const handleUpdate = async (payload) => {
    const res = await api.put(`/companies/${id}`, payload);
    setCompany(res.data.company);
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
    { id: 'contacts', label: `Contacts (${counts.contactsCount})`, icon: Users },
    { id: 'leads', label: `Leads (${counts.leadsCount})`, icon: Target },
    { id: 'timeline', label: `Activity Timeline (${counts.activitiesCount})`, icon: Activity },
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
          <Button size="sm" variant="outline" onClick={() => setModalOpen(true)}>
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

      {/* Tab Content */}
      {activeTab === 'overview' && (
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
            title="Intent Signal Breakdown"
            subtitle="Populated dynamically as visitor events are captured in Modules 4–5"
          >
            <dl className="space-y-2.5 text-xs">
              {[
                ['Homepage Visits', company.scoreBreakdown?.homepageVisit || 0],
                ['Product Page Visits', company.scoreBreakdown?.productVisit || 0],
                ['Pricing Page Visits', company.scoreBreakdown?.pricingVisit || 0],
                ['Brochure Downloads', company.scoreBreakdown?.brochureDownload || 0],
                ['Contact Form Enquiries', company.scoreBreakdown?.contactForm || 0],
                ['Repeated Website Visits', company.scoreBreakdown?.repeatedVisit || 0],
              ].map(([label, pts]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-[#F0EEE8] pb-2 last:border-0 last:pb-0"
                >
                  <dt className="text-[#5B616E]">{label}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#111318]">+{pts} pts</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      )}

      {activeTab === 'contacts' && (
        <EmptyState
          icon={Users}
          title="Company Contacts Workspace"
          description="Stakeholder contacts (CEO, IT Manager, Procurement) for this account will be managed here in Module 3."
        />
      )}

      {activeTab === 'leads' && (
        <EmptyState
          icon={Target}
          title="Account Sales Leads"
          description="Opportunities and 7-stage pipeline tracking linked to this company will activate in Module 3."
        />
      )}

      {activeTab === 'timeline' && (
        <EmptyState
          icon={Activity}
          title="Live Website Activity Timeline"
          description="Tracked AureliaERP visits, brochure downloads, and enquiry events will stream here in Modules 4–5."
        />
      )}

      <CompanyFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleUpdate}
        editingCompany={company}
        reps={reps}
        canAssignRep={canAssign}
      />
    </div>
  );
}
