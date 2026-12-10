import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, inputBaseClass } from '../components/ui/FormField';

const ROLES = ['Admin', 'Sales Manager', 'Sales Representative', 'Marketing Manager'];

const ROLE_TONES = {
  Admin: 'ink',
  'Sales Manager': 'gold',
  'Sales Representative': 'emerald',
  'Marketing Manager': 'amber',
};

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'Sales Representative',
  phone: '',
  department: '',
  isActive: true,
};

export function UserManagementPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/users', {
          params: {
            page,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(roleFilter ? { role: roleFilter } : {}),
          },
        });
        setUsers(res.data.users || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setBanner({ type: 'error', message: err.message });
      } finally {
        setLoading(false);
      }
    },
    [search, roleFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(1), 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (target) => {
    setEditingUser(target);
    setForm({
      name: target.name,
      email: target.email,
      password: '',
      role: target.role,
      phone: target.phone || '',
      department: target.department || '',
      isActive: target.isActive,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim()) {
      setFormError('Full name is required.');
      return;
    }
    if (!editingUser && (!form.email.trim() || !form.password || form.password.length < 6)) {
      setFormError('Email and a password (min 6 chars) are required for new users.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        const payload = {
          name: form.name.trim(),
          role: form.role,
          phone: form.phone.trim(),
          department: form.department.trim(),
          isActive: form.isActive,
          ...(form.password ? { password: form.password } : {}),
        };
        const res = await api.put(`/users/${editingUser._id}`, payload);
        setBanner({ type: 'success', message: res.data.message });
      } else {
        const res = await api.post('/users', form);
        setBanner({ type: 'success', message: res.data.message });
      }
      setModalOpen(false);
      fetchUsers(pagination.page);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (target) => {
    if (!window.confirm(`Delete user "${target.name}" (${target.email})?`)) return;
    setBanner(null);
    try {
      const res = await api.delete(`/users/${target._id}`);
      setBanner({ type: 'success', message: res.data.message });
      fetchUsers(pagination.page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">User Management</h1>
            <Badge tone="gold" mono>
              ADMIN RBAC
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Provision team members, assign roles, and control active access across MarketPulse.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add User
        </Button>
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
              placeholder="Search by name, email, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputBaseClass} pl-9`}
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={`${inputBaseClass} w-auto min-w-[190px]`}
          >
            <option value="">All Roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <div className="font-mono text-xs text-[#5B616E]">
            {pagination.total} user{pagination.total === 1 ? '' : 's'}
          </div>
        </div>
      </Card>

      {/* Users Table */}
      <Card noPadding>
        {loading ? (
          <LoadingSpinner label="Loading user directory..." />
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No matching users"
              description="Try clearing your search filter or add a new team member."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#5B616E]">
                <tr>
                  <th className="px-5 py-3">Team Member</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8]">
                {users.map((u) => {
                  const isSelf = u._id === currentUser?._id;
                  return (
                    <tr key={u._id} className="hover:bg-[#FAF9F6]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#111318]">
                          {u.name}{' '}
                          {isSelf && (
                            <span className="ml-1 font-mono text-[10px] text-[#B47B2B]">(You)</span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-[#5B616E]">{u.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={ROLE_TONES[u.role] || 'neutral'}>{u.role}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-[#3F4450]">{u.department || '—'}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={u.isActive ? 'emerald' : 'crimson'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(u)}>
                            <Pencil className="h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isSelf}
                            onClick={() => handleDelete(u)}
                            title={isSelf ? 'Cannot delete yourself' : 'Delete user'}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
                onClick={() => fetchUsers(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchUsers(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit User · ${editingUser.name}` : 'Provision New User'}
        subtitle="Assign role permissions and account access"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <AlertBanner type="error" message={formError} onClose={() => setFormError('')} />

          <FormField label="Full Name" required>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Email Address" required>
            <input
              type="email"
              disabled={Boolean(editingUser)}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Role" required>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={inputBaseClass}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Department">
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Phone">
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={editingUser ? 'Reset Password (Optional)' : 'Password'}
              required={!editingUser}
            >
              <input
                type="password"
                placeholder={editingUser ? 'Leave blank to keep' : 'Min 6 characters'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          {editingUser && (
            <label className="flex items-center gap-2 text-xs font-medium text-[#111318]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-[#D8D3C5] accent-[#B47B2B]"
              />
              Account is active and permitted to sign in
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              <ShieldCheck className="h-4 w-4" />
              {submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
