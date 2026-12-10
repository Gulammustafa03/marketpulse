import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Megaphone, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { inputBaseClass } from '../components/ui/FormField';
import { CampaignFormModal } from '../components/campaigns/CampaignFormModal';
import { formatDateShort } from '../utils/formatters';

const STATUS_TONES = {
  Draft: 'neutral',
  Active: 'emerald',
  Completed: 'gold',
};

export function CampaignsPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('Admin', 'Marketing Manager');

  const [campaigns, setCampaigns] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchCampaigns = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/campaigns', {
          params: {
            page,
            limit: 10,
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
            ...(statusFilter ? { status: statusFilter } : {}),
          },
        });
        setCampaigns(res.data.campaigns || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setBanner({ type: 'error', message: err.message });
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, statusFilter]
  );

  useEffect(() => {
    fetchCampaigns(1);
  }, [fetchCampaigns]);

  const handleSave = async (payload) => {
    if (editingCampaign) {
      const res = await api.put(`/campaigns/${editingCampaign._id}`, payload);
      setBanner({ type: 'success', message: res.data.message });
    } else {
      const res = await api.post('/campaigns', payload);
      setBanner({ type: 'success', message: res.data.message });
    }
    fetchCampaigns(pagination.page);
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete campaign "${c.name}"?`)) return;
    try {
      const res = await api.delete(`/campaigns/${c._id}`);
      setBanner({ type: 'success', message: res.data.message });
      fetchCampaigns(pagination.page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">
              Marketing Campaigns
            </h1>
            <Badge tone="gold" mono>
              ABM TARGETING
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Segment jewellery accounts by industry, region, size, and minimum buying intent score.
          </p>
        </div>

        {canManage && (
          <Button
            variant="gold"
            onClick={() => {
              setEditingCampaign(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Campaign
          </Button>
        )}
      </div>

      <AlertBanner
        type={banner?.type}
        message={banner?.message}
        onClose={() => setBanner(null)}
      />

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E94A0]" />
            <input
              type="text"
              placeholder="Search campaign name, industry, or location..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={`${inputBaseClass} pl-9`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${inputBaseClass} w-auto min-w-[160px]`}
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
          </select>
          <span className="font-mono text-xs text-[#5B616E]">{pagination.total} campaigns</span>
        </div>
      </Card>

      <Card noPadding>
        {loading ? (
          <LoadingSpinner label="Loading ABM campaigns..." />
        ) : campaigns.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Megaphone}
              title="No campaigns created yet"
              description="Build a targeted ABM campaign matching high-intent jewellery prospects."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#5B616E]">
                <tr>
                  <th className="px-5 py-3">Campaign</th>
                  <th className="px-4 py-3">Audience Criteria</th>
                  <th className="px-4 py-3">Window</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Performance</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8]">
                {campaigns.map((camp) => (
                  <tr key={camp._id} className="hover:bg-[#FAF9F6]">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/campaigns/${camp._id}`}
                        className="font-semibold text-[#111318] hover:text-[#B47B2B] hover:underline"
                      >
                        {camp.name}
                      </Link>
                      {camp.description && (
                        <div className="mt-0.5 max-w-xs truncate text-[11px] text-[#5B616E]">
                          {camp.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-[#3F4450]">
                      <div>
                        {camp.targetIndustry || 'Any'} · {camp.targetLocation || 'Any'}
                      </div>
                      <div className="mt-0.5 font-mono text-[#5B616E]">
                        Min Intent ≥ {camp.minIntentScore}
                        {camp.targetCompanySizes?.length > 0
                          ? ` · ${camp.targetCompanySizes.join('/')}`
                          : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#5B616E]">
                      {formatDateShort(camp.startDate)} → {formatDateShort(camp.endDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={STATUS_TONES[camp.status] || 'neutral'}>{camp.status}</Badge>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px]">
                      <div className="font-semibold text-[#111318]">
                        {camp.analytics?.totalTargetedCompanies || 0} accounts ·{' '}
                        {camp.analytics?.totalContactsTargeted || 0} contacts
                      </div>
                      <div className="text-[#0F766E]">
                        {camp.analytics?.enquiriesCount || 0} enquiries ·{' '}
                        {camp.analytics?.conversionRate || 0}% conv.
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/campaigns/${camp._id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E4E1D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111318] hover:bg-[#FAF9F6]"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Link>
                        {canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingCampaign(camp);
                                setModalOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleDelete(camp)}>
                              <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CampaignFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editingCampaign={editingCampaign}
      />
    </div>
  );
}
