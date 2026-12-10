import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Mail, Pencil, Phone, Plus, Search, Trash2, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { inputBaseClass } from '../components/ui/FormField';
import { ContactFormModal } from '../components/contacts/ContactFormModal';

export function ContactsPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole('Admin', 'Sales Manager', 'Sales Representative');

  const [contacts, setContacts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api
      .get('/companies', { params: { limit: 50, sortBy: 'name', sortOrder: 'asc' } })
      .then((res) => setCompanies(res.data.companies || []))
      .catch(() => {});
  }, []);

  const fetchContacts = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/contacts', {
          params: {
            page,
            limit: 12,
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
            ...(companyFilter ? { companyId: companyFilter } : {}),
          },
        });
        setContacts(res.data.contacts || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setBanner({ type: 'error', message: err.message });
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, companyFilter]
  );

  useEffect(() => {
    fetchContacts(1);
  }, [fetchContacts]);

  const handleSave = async (payload) => {
    if (editingContact) {
      const res = await api.put(`/contacts/${editingContact._id}`, payload);
      setBanner({ type: 'success', message: res.data.message });
    } else {
      const res = await api.post('/contacts', payload);
      setBanner({ type: 'success', message: res.data.message });
    }
    fetchContacts(pagination.page);
  };

  const handleDelete = async (contact) => {
    if (!window.confirm(`Delete contact ${contact.firstName} ${contact.lastName}?`)) return;
    try {
      const res = await api.delete(`/contacts/${contact._id}`);
      setBanner({ type: 'success', message: res.data.message });
      fetchContacts(pagination.page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">Contacts Directory</h1>
            <Badge tone="gold" mono>
              DECISION MAKERS
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Manage CEOs, IT heads, and marketing stakeholders linked to target companies.
          </p>
        </div>

        {canEdit && (
          <Button
            onClick={() => {
              setEditingContact(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Contact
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
              placeholder="Search name, designation, email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={`${inputBaseClass} pl-9`}
            />
          </div>
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className={`${inputBaseClass} w-auto min-w-[220px]`}
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="font-mono text-xs text-[#5B616E]">{pagination.total} contacts</span>
        </div>
      </Card>

      <Card noPadding>
        {loading ? (
          <LoadingSpinner label="Loading stakeholder contacts..." />
        ) : contacts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No contacts found"
              description="Add key decision makers from your target jewellery accounts."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#5B616E]">
                <tr>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-4 py-3">Designation</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Channels</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8]">
                {contacts.map((contact) => (
                  <tr key={contact._id} className="hover:bg-[#FAF9F6]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 font-semibold text-[#111318]">
                        <span>
                          {contact.firstName} {contact.lastName}
                        </span>
                        {contact.isPrimary && <Badge tone="gold">Primary</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#3F4450]">{contact.designation}</td>
                    <td className="px-4 py-3.5">
                      {contact.companyId ? (
                        <Link
                          to={`/companies/${contact.companyId._id}`}
                          className="inline-flex items-center gap-1.5 font-medium text-[#111318] hover:text-[#B47B2B] hover:underline"
                        >
                          <Building2 className="h-3.5 w-3.5 text-[#B47B2B]" />
                          {contact.companyId.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-0.5 font-mono text-[11px] text-[#5B616E]">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {contact.email}
                        </span>
                        {contact.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {contact.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {canEdit && (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingContact(contact);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(contact)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                          </Button>
                        </div>
                      )}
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
                onClick={() => fetchContacts(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchContacts(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ContactFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editingContact={editingContact}
        companies={companies}
      />
    </div>
  );
}
