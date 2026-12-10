import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowUpDown,
  Building2,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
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
import { inputBaseClass } from '../components/ui/FormField';
import { CompanyFormModal } from '../components/companies/CompanyFormModal';
import { formatCurrencyCompact } from '../utils/formatters';

const STATUS_TONES = {
  Prospect: 'gold',
  Customer: 'emerald',
  Inactive: 'neutral',
};

export function CompaniesPage() {
  const { hasRole } = useAuth();
  const canCreateOrEdit = hasRole('Admin', 'Sales Manager', 'Sales Representative');
  const canManageLifecycle = hasRole('Admin', 'Sales Manager');

  const [companies, setCompanies] = useState([]);
  const [reps, setReps] = useState([]);
  const [facets, setFacets] = useState({ industries: [], locations: [] });
  const [summary, setSummary] = useState({ totalActive: 0, highIntentCount: 0, customerCount: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState({
    industry: '',
    location: '',
    companySize: '',
    status: '',
    intentTier: '',
    sortBy: 'intentScore',
    sortOrder: 'desc',
    includeArchived: false,
  });

  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [nlQuery, setNlQuery] = useState('');
  const [nlAppliedFilters, setNlAppliedFilters] = useState(null);
  const [nlLoading, setNlLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!canManageLifecycle) return;
    api
      .get('/users', { params: { role: 'Sales Representative', limit: 50 } })
      .then((res) => setReps(res.data.users || []))
      .catch(() => {});
  }, [canManageLifecycle]);

  const fetchCompanies = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/companies', {
          params: {
            page,
            limit: 8,
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
            ...(filters.industry ? { industry: filters.industry } : {}),
            ...(filters.location ? { location: filters.location } : {}),
            ...(filters.companySize ? { companySize: filters.companySize } : {}),
            ...(filters.status ? { status: filters.status } : {}),
            ...(filters.intentTier ? { intentTier: filters.intentTier } : {}),
            sortBy: filters.sortBy,
            sortOrder: filters.sortOrder,
            includeArchived: String(filters.includeArchived),
          },
        });
        setCompanies(res.data.companies || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
        setFacets(res.data.facets || { industries: [], locations: [] });
        setSummary(res.data.summary || { totalActive: 0, highIntentCount: 0, customerCount: 0 });
      } catch (err) {
        setBanner({ type: 'error', message: err.message });
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, filters]
  );

  useEffect(() => {
    fetchCompanies(1);
  }, [fetchCompanies]);

  const handleSaveCompany = async (payload) => {
    if (editingCompany) {
      const res = await api.put(`/companies/${editingCompany._id}`, payload);
      setBanner({ type: 'success', message: res.data.message });
    } else {
      const res = await api.post('/companies', payload);
      setBanner({ type: 'success', message: res.data.message });
    }
    fetchCompanies(pagination.page);
  };

  const handleArchiveToggle = async (company) => {
    try {
      const endpoint = company.isArchived
        ? `/companies/${company._id}/restore`
        : `/companies/${company._id}/archive`;
      const res = await api.patch(endpoint);
      setBanner({ type: 'success', message: res.data.message });
      fetchCompanies(pagination.page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  const handleDelete = async (company) => {
    if (!window.confirm(`Permanently delete "${company.name}"? This cannot be undone.`)) return;
    try {
      const res = await api.delete(`/companies/${company._id}`);
      setBanner({ type: 'success', message: res.data.message });
      fetchCompanies(pagination.page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setNlQuery('');
    setNlAppliedFilters(null);
    setFilters({
      industry: '',
      location: '',
      companySize: '',
      status: '',
      intentTier: '',
      sortBy: 'intentScore',
      sortOrder: 'desc',
      includeArchived: false,
    });
  };

  const handleNaturalSearch = async (e) => {
    e.preventDefault();
    if (!nlQuery.trim()) return;
    setNlLoading(true);
    setBanner(null);
    try {
      const res = await api.post('/ai/natural-search', { query: nlQuery.trim() });
      const parsed = res.data.parsedFilters || {};
      setNlAppliedFilters(parsed);
      setFilters((prev) => ({
        ...prev,
        industry: parsed.industry || '',
        location: parsed.location || '',
        companySize: parsed.companySize || '',
        status: parsed.status || '',
        intentTier: parsed.intentTier || '',
      }));
      setCompanies(res.data.companies || []);
      setPagination({ page: 1, totalPages: 1, total: res.data.count || 0 });
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setNlLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">
              Companies &amp; Target Accounts
            </h1>
            <Badge tone="gold" mono>
              ACCOUNT DATABASE
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Prioritize jewellery manufacturers, wholesalers, and retail chains by buying intent
            and revenue potential.
          </p>
        </div>

        {canCreateOrEdit && (
          <Button
            onClick={() => {
              setEditingCompany(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Company
          </Button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#5B616E]">
            Active Accounts
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#111318]">
            {summary.totalActive}
          </div>
        </Card>
        <Card>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#5B616E]">
            High Intent (70+)
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F766E]">
            {summary.highIntentCount}
          </div>
        </Card>
        <Card>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#5B616E]">
            Converted Customers
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#B47B2B]">
            {summary.customerCount}
          </div>
        </Card>
      </div>

      <AlertBanner
        type={banner?.type}
        message={banner?.message}
        onClose={() => setBanner(null)}
      />

      {/* Natural Language AI Search */}
      <Card>
        <form onSubmit={handleNaturalSearch} className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B47B2B]" />
            <input
              type="text"
              placeholder='Ask in plain English, e.g. "Show me jewellery companies in Mumbai with high buying intent"'
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              className={`${inputBaseClass} pl-9`}
            />
          </div>
          <Button type="submit" size="sm" variant="gold" disabled={nlLoading || !nlQuery.trim()}>
            {nlLoading ? 'Parsing...' : 'AI Filter Search'}
          </Button>
          {nlAppliedFilters && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#5B616E]">Parsed:</span>
              {Object.entries(nlAppliedFilters).map(([k, v]) => (
                <Badge key={k} tone="gold" mono>
                  {k}: {v}
                </Badge>
              ))}
            </div>
          )}
        </form>
      </Card>

      {/* Search, Filter & Sort Toolbar */}
      <Card>
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E94A0]" />
            <input
              type="text"
              placeholder="Search company, city, industry..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={`${inputBaseClass} pl-9`}
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={filters.industry}
              onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">All Industries</option>
              {facets.industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">All Locations</option>
              {facets.locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={filters.companySize}
              onChange={(e) => setFilters({ ...filters, companySize: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">All Sizes</option>
              <option value="Small">Small</option>
              <option value="Medium">Medium</option>
              <option value="Large">Large</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">All Statuses</option>
              <option value="Prospect">Prospect</option>
              <option value="Customer">Customer</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EEE8] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.intentTier}
              onChange={(e) => setFilters({ ...filters, intentTier: e.target.value })}
              className="rounded-md border border-[#E4E1D8] bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#111318]"
            >
              <option value="">All Intent Tiers</option>
              <option value="High">High Intent (70–100)</option>
              <option value="Medium">Medium Intent (40–69)</option>
              <option value="Low">Low Intent (0–39)</option>
            </select>
            <span className="text-[#5B616E]">Sort by:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              className="rounded-md border border-[#E4E1D8] bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#111318]"
            >
              <option value="intentScore">Intent Score</option>
              <option value="annualRevenue">Annual Revenue</option>
              <option value="employeeCount">Employee Count</option>
              <option value="createdAt">Created Date</option>
              <option value="name">Company Name</option>
            </select>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setFilters({
                  ...filters,
                  sortOrder: filters.sortOrder === 'desc' ? 'asc' : 'desc',
                })
              }
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {filters.sortOrder === 'desc' ? 'Desc' : 'Asc'}
            </Button>

            {canManageLifecycle && (
              <label className="ml-2 inline-flex items-center gap-1.5 text-xs text-[#5B616E]">
                <input
                  type="checkbox"
                  checked={filters.includeArchived}
                  onChange={(e) =>
                    setFilters({ ...filters, includeArchived: e.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-[#B47B2B]"
                />
                Include Archived
              </label>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[#5B616E]">
              {pagination.total} matching record{pagination.total === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#B47B2B] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </Card>

      {/* Accounts Table */}
      <Card noPadding>
        {loading ? (
          <LoadingSpinner label="Querying target accounts..." />
        ) : companies.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Building2}
              title="No companies match these filters"
              description="Adjust your search criteria or register a new jewellery business account."
              action={
                canCreateOrEdit ? (
                  <Button
                    onClick={() => {
                      setEditingCompany(null);
                      setModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add First Company
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#5B616E]">
                <tr>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-4 py-3">Industry &amp; Location</th>
                  <th className="px-4 py-3">Scale &amp; Revenue</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Buying Intent</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8]">
                {companies.map((company) => (
                  <tr
                    key={company._id}
                    className={`hover:bg-[#FAF9F6] ${company.isArchived ? 'opacity-60' : ''}`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/companies/${company._id}`}
                          className="font-semibold text-[#111318] hover:text-[#B47B2B] hover:underline"
                        >
                          {company.name}
                        </Link>
                        {company.isArchived && <Badge tone="neutral">Archived</Badge>}
                      </div>
                      {company.website && (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#5B616E] hover:text-[#B47B2B]"
                        >
                          {company.website.replace(/^https?:\/\//, '')}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#111318]">{company.industry}</div>
                      <div className="text-[11px] text-[#5B616E]">{company.location}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono font-medium tabular-nums text-[#111318]">
                        {formatCurrencyCompact(company.annualRevenue)}
                      </div>
                      <div className="text-[11px] text-[#5B616E]">
                        {company.companySize} · {company.employeeCount} emp
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={STATUS_TONES[company.status] || 'neutral'}>
                        {company.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <IntentGauge score={company.intentScore} compact />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/companies/${company._id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E4E1D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111318] hover:bg-[#FAF9F6]"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Link>
                        {canCreateOrEdit && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingCompany(company);
                              setModalOpen(true);
                            }}
                            title="Edit company"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canManageLifecycle && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleArchiveToggle(company)}
                              title={company.isArchived ? 'Restore company' : 'Archive company'}
                            >
                              {company.isArchived ? (
                                <ArchiveRestore className="h-3.5 w-3.5 text-[#0F766E]" />
                              ) : (
                                <Archive className="h-3.5 w-3.5 text-[#5B616E]" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(company)}
                              title="Delete permanently"
                            >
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

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#EFECE4] px-5 py-3 text-xs">
            <span className="font-mono text-[#5B616E]">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => fetchCompanies(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchCompanies(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <CompanyFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveCompany}
        editingCompany={editingCompany}
        reps={reps}
        canAssignRep={canManageLifecycle}
      />
    </div>
  );
}
