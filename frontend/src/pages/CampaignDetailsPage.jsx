import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, RefreshCw, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { IntentGauge } from '../components/ui/IntentGauge';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDateShort } from '../utils/formatters';

export function CampaignDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canManage = hasRole('Admin', 'Marketing Manager');

  const [campaign, setCampaign] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadCampaign = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/campaigns/${id}`);
      setCampaign(res.data.campaign);
      setAccounts(res.data.accounts || []);
      setAnalytics(res.data.analytics || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCampaign();
  }, [loadCampaign]);

  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      const res = await api.put(`/campaigns/${id}`, { status: newStatus });
      setCampaign(res.data.campaign);
      setAccounts(res.data.accounts || []);
      setAnalytics(res.data.analytics || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleRematchAudience = async () => {
    setUpdating(true);
    try {
      const res = await api.put(`/campaigns/${id}`, { rematchAudience: true });
      setCampaign(res.data.campaign);
      setAccounts(res.data.accounts || []);
      setAnalytics(res.data.analytics || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleRemoveCompany = async (companyId) => {
    try {
      const res = await api.delete(`/campaigns/${id}/accounts/${companyId}`);
      setAccounts(res.data.accounts || []);
      setAnalytics(res.data.analytics || null);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading campaign performance..." />;

  if (error || !campaign) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Button variant="outline" onClick={() => navigate('/campaigns')}>
          <ArrowLeft className="h-4 w-4" />
          Back to Campaigns
        </Button>
        <AlertBanner type="error" message={error || 'Campaign not found.'} />
      </div>
    );
  }

  const metricCards = [
    ['Targeted Companies', analytics?.totalTargetedCompanies ?? 0, 'text-[#111318]'],
    ['Contacts Targeted', analytics?.totalContactsTargeted ?? 0, 'text-[#111318]'],
    ['Website Enquiries', analytics?.enquiriesCount ?? 0, 'text-[#B47B2B]'],
    ['Converted Leads', analytics?.convertedLeadsCount ?? 0, 'text-[#0F766E]'],
    ['Conversion Rate', `${analytics?.conversionRate ?? 0}%`, 'text-[#0F766E]'],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/campaigns"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B616E] hover:text-[#111318]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Campaigns
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">
            <select
              disabled={updating}
              value={campaign.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-lg border border-[#E4E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#111318]"
            >
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
            <Button size="sm" variant="outline" disabled={updating} onClick={handleRematchAudience}>
              <RefreshCw className={`h-3.5 w-3.5 ${updating ? 'animate-spin' : ''}`} />
              Sync Matching Accounts
            </Button>
          </div>
        )}
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#111318]">{campaign.name}</h1>
              <Badge tone={campaign.status === 'Active' ? 'emerald' : 'gold'}>
                {campaign.status}
              </Badge>
            </div>
            {campaign.description && (
              <p className="max-w-2xl text-xs text-[#5B616E]">{campaign.description}</p>
            )}
            <div className="flex flex-wrap gap-3 pt-1 font-mono text-[11px] text-[#5B616E]">
              <span>Industry: {campaign.targetIndustry || 'Any'}</span>
              <span>·</span>
              <span>Location: {campaign.targetLocation || 'Any'}</span>
              <span>·</span>
              <span>Min Intent: {campaign.minIntentScore}</span>
              <span>·</span>
              <span>
                {formatDateShort(campaign.startDate)} → {formatDateShort(campaign.endDate)}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Campaign Analytics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {metricCards.map(([label, val, colorClass]) => (
          <Card key={label}>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#5B616E]">
              {label}
            </div>
            <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${colorClass}`}>
              {val}
            </div>
          </Card>
        ))}
      </div>

      {/* Associated Companies */}
      <Card
        title="Targeted Accounts"
        subtitle="Companies matched to this campaign's audience criteria"
        noPadding
      >
        {accounts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Building2}
              title="No companies associated with this campaign"
              description="Adjust your audience filters or click Sync Matching Accounts above."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#5B616E]">
                <tr>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-4 py-3">Industry &amp; Location</th>
                  <th className="px-4 py-3">Intent Score</th>
                  <th className="px-4 py-3">Contacts</th>
                  <th className="px-4 py-3">Enquiries / Conv.</th>
                  <th className="px-4 py-3">Engagement</th>
                  {canManage && <th className="px-5 py-3 text-right">Remove</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8]">
                {accounts.map((row) => (
                  <tr key={row._id} className="hover:bg-[#FAF9F6]">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/companies/${row.company._id}`}
                        className="font-semibold text-[#111318] hover:text-[#B47B2B] hover:underline"
                      >
                        {row.company.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-[#5B616E]">
                      {row.company.industry} · {row.company.location}
                    </td>
                    <td className="px-4 py-3.5">
                      <IntentGauge score={row.company.intentScore} compact />
                    </td>
                    <td className="px-4 py-3.5 font-mono">{row.contactsCount}</td>
                    <td className="px-4 py-3.5 font-mono">
                      {row.enquiriesCount} / {row.convertedLeadsCount}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          row.engagementStatus === 'Converted'
                            ? 'emerald'
                            : row.engagementStatus === 'Enquired'
                            ? 'gold'
                            : 'neutral'
                        }
                      >
                        {row.engagementStatus}
                      </Badge>
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemoveCompany(row.company._id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
