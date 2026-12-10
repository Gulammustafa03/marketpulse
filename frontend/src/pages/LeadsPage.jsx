import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Columns3,
  List,
  Plus,
  Search,
  Target,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { inputBaseClass } from '../components/ui/FormField';
import { LEAD_STAGES, LeadFormModal } from '../components/leads/LeadFormModal';
import { LeadDetailDrawer } from '../components/leads/LeadDetailDrawer';
import { formatCurrencyCompact, formatDateShort } from '../utils/formatters';

const STAGE_TONES = {
  New: 'neutral',
  Contacted: 'amber',
  Qualified: 'gold',
  Proposal: 'gold',
  Negotiation: 'amber',
  Converted: 'emerald',
  Lost: 'crimson',
};

export function LeadsPage() {
  const { hasRole } = useAuth();
  const isManagerOrAdmin = hasRole('Admin', 'Sales Manager');

  const [viewMode, setViewMode] = useState('kanban');
  const [leads, setLeads] = useState([]);
  const [stageCounts, setStageCounts] = useState({});
  const [companies, setCompanies] = useState([]);
  const [reps, setReps] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [repFilter, setRepFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api
      .get('/companies', { params: { limit: 50, sortBy: 'name', sortOrder: 'asc' } })
      .then((res) => setCompanies(res.data.companies || []))
      .catch(() => {});

    if (isManagerOrAdmin) {
      api
        .get('/users', { params: { role: 'Sales Representative', limit: 50 } })
        .then((res) => setReps(res.data.users || []))
        .catch(() => {});
    }
  }, [isManagerOrAdmin]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/leads', {
        params: {
          limit: 100,
          ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(repFilter ? { assignedTo: repFilter } : {}),
        },
      });
      setLeads(res.data.leads || []);
      setStageCounts(res.data.stageCounts || {});
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, repFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleCreateLead = async (payload) => {
    const res = await api.post('/leads', payload);
    setBanner({ type: 'success', message: res.data.message });
    fetchLeads();
  };

  const handleQuickStageChange = async (leadId, newStatus) => {
    try {
      const res = await api.put(`/leads/${leadId}`, { status: newStatus });
      setLeads((prev) => prev.map((l) => (l._id === leadId ? res.data.lead : l)));
      fetchLeads();
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  const handleLeadUpdated = (updatedLead) => {
    setSelectedLead(updatedLead);
    setLeads((prev) => prev.map((l) => (l._id === updatedLead._id ? updatedLead : l)));
    fetchLeads();
  };

  const handleLeadDeleted = (deletedId) => {
    setLeads((prev) => prev.filter((l) => l._id !== deletedId));
    setBanner({ type: 'success', message: 'Lead deleted.' });
    fetchLeads();
  };

  const openPipelineValue = LEAD_STAGES.filter((s) => !['Converted', 'Lost'].includes(s)).reduce(
    (sum, stage) => sum + (stageCounts[stage]?.totalValue || 0),
    0
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">
              Sales Leads Pipeline
            </h1>
            <Badge tone="gold" mono>
              7-STAGE PIPELINE
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Open Pipeline Value:{' '}
            <span className="font-mono font-semibold text-[#111318]">
              {formatCurrencyCompact(openPipelineValue)}
            </span>{' '}
            · Track opportunities from discovery through conversion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4E1D8] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#111318] text-white'
                  : 'text-[#5B616E] hover:text-[#111318]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#111318] text-white'
                  : 'text-[#5B616E] hover:text-[#111318]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>

          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Lead
          </Button>
        </div>
      </div>

      <AlertBanner
        type={banner?.type}
        message={banner?.message}
        onClose={() => setBanner(null)}
      />

      {/* Filter Bar */}
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E94A0]" />
            <input
              type="text"
              placeholder="Search lead title, company, or source..."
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
            <option value="">All Stages</option>
            {LEAD_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {isManagerOrAdmin && (
            <select
              value={repFilter}
              onChange={(e) => setRepFilter(e.target.value)}
              className={`${inputBaseClass} w-auto min-w-[180px]`}
            >
              <option value="">All Representatives</option>
              {reps.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </Card>

      {loading ? (
        <LoadingSpinner label="Loading sales pipeline..." />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No leads in pipeline"
          description="Create a new sales opportunity for one of your target jewellery companies."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Lead
            </Button>
          }
        />
      ) : viewMode === 'kanban' ? (
        /* 7-Stage Kanban Board */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {LEAD_STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage);
            const stageValue = stageLeads.reduce((s, l) => s + (l.estimatedValue || 0), 0);

            return (
              <div
                key={stage}
                className="flex w-72 shrink-0 flex-col rounded-xl border border-[#E4E1D8] bg-[#FAF9F6]"
              >
                <div className="flex items-center justify-between border-b border-[#EFECE4] px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <Badge tone={STAGE_TONES[stage] || 'neutral'}>{stage}</Badge>
                    <span className="font-mono text-xs font-semibold text-[#111318]">
                      {stageLeads.length}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#5B616E]">
                    {formatCurrencyCompact(stageValue)}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 p-2.5">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead._id}
                      className="rounded-lg border border-[#E4E1D8] bg-white p-3 shadow-[0_1px_2px_rgba(17,19,24,0.03)] transition-colors hover:border-[#B47B2B]"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedLead(lead)}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="text-xs font-semibold leading-snug text-[#111318] hover:text-[#B47B2B]">
                          {lead.title}
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[11px] text-[#5B616E]">
                          <Building2 className="h-3 w-3 shrink-0 text-[#B47B2B]" />
                          <span className="truncate">{lead.companyId?.name || '—'}</span>
                        </div>
                      </button>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#F0EEE8] pt-2">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#111318]">
                          {formatCurrencyCompact(lead.estimatedValue)}
                        </span>
                        {lead.nextFollowUp && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#5B616E]">
                            <Calendar className="h-3 w-3" />
                            {formatDateShort(lead.nextFollowUp)}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="truncate text-[10px] text-[#5B616E]">
                          {lead.assignedTo?.name || 'Unassigned'}
                        </span>
                        <select
                          aria-label={`Change stage for ${lead.title}`}
                          value={lead.status}
                          onChange={(e) => handleQuickStageChange(lead._id, e.target.value)}
                          className="rounded border border-[#E4E1D8] bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-medium text-[#111318]"
                        >
                          {LEAD_STAGES.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <Card noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#5B616E]">
                <tr>
                  <th className="px-5 py-3">Lead</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Est. Value</th>
                  <th className="px-4 py-3">Assigned Rep</th>
                  <th className="px-4 py-3">Follow-Up</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8]">
                {leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-[#FAF9F6]">
                    <td className="px-5 py-3.5 font-semibold text-[#111318]">{lead.title}</td>
                    <td className="px-4 py-3.5">
                      {lead.companyId ? (
                        <Link
                          to={`/companies/${lead.companyId._id}`}
                          className="text-[#111318] hover:text-[#B47B2B] hover:underline"
                        >
                          {lead.companyId.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={STAGE_TONES[lead.status] || 'neutral'}>{lead.status}</Badge>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-medium tabular-nums">
                      {formatCurrencyCompact(lead.estimatedValue)}
                    </td>
                    <td className="px-4 py-3.5 text-[#3F4450]">
                      {lead.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#5B616E]">
                      {formatDateShort(lead.nextFollowUp)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelectedLead(lead)}>
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <LeadFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreateLead}
        companies={companies}
        reps={reps}
        canAssign={isManagerOrAdmin}
      />

      <LeadDetailDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onLeadUpdated={handleLeadUpdated}
        onLeadDeleted={handleLeadDeleted}
        reps={reps}
        canAssign={isManagerOrAdmin}
        canDelete={isManagerOrAdmin}
      />
    </div>
  );
}
