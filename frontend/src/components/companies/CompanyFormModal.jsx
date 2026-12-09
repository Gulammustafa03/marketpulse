import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { FormField, inputBaseClass } from '../ui/FormField';

const SIZES = ['Small', 'Medium', 'Large'];
const STATUSES = ['Prospect', 'Customer', 'Inactive'];

const INITIAL_FORM = {
  name: '',
  website: '',
  industry: 'Jewellery',
  location: '',
  employeeCount: 50,
  annualRevenue: 25000000,
  companySize: 'Medium',
  status: 'Prospect',
  assignedTo: '',
};

export function CompanyFormModal({
  open,
  onClose,
  onSave,
  editingCompany = null,
  reps = [],
  canAssignRep = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingCompany) {
      setForm({
        name: editingCompany.name || '',
        website: editingCompany.website || '',
        industry: editingCompany.industry || 'Jewellery',
        location: editingCompany.location || '',
        employeeCount: editingCompany.employeeCount ?? 50,
        annualRevenue: editingCompany.annualRevenue ?? 0,
        companySize: editingCompany.companySize || 'Medium',
        status: editingCompany.status || 'Prospect',
        assignedTo: editingCompany.assignedTo?._id || editingCompany.assignedTo || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [open, editingCompany]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Company name is required.');
      return;
    }
    if (!form.location.trim()) {
      setError('Location (city or country) is required.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        website: form.website.trim(),
        industry: form.industry.trim() || 'Jewellery',
        location: form.location.trim(),
        employeeCount: Number(form.employeeCount) || 1,
        annualRevenue: Number(form.annualRevenue) || 0,
        assignedTo: canAssignRep ? form.assignedTo || null : undefined,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save company.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-xl"
      title={editingCompany ? `Edit Account · ${editingCompany.name}` : 'Add Target Company'}
      subtitle="Maintain firmographics, account status, and territory assignment"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Company Name" required>
            <input
              type="text"
              placeholder="e.g. Zaveri Heritage Jewels"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Website">
            <input
              type="url"
              placeholder="https://example.in"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Industry" required>
            <input
              type="text"
              placeholder="Jewellery Manufacturing"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Location" required>
            <input
              type="text"
              placeholder="Mumbai, India"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Employee Count">
            <input
              type="number"
              min="1"
              value={form.employeeCount}
              onChange={(e) => setForm({ ...form, employeeCount: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Annual Revenue (INR)">
            <input
              type="number"
              min="0"
              step="100000"
              value={form.annualRevenue}
              onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Company Size">
            <select
              value={form.companySize}
              onChange={(e) => setForm({ ...form, companySize: e.target.value })}
              className={inputBaseClass}
            >
              {SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Account Status">
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputBaseClass}
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </FormField>

          {canAssignRep && (
            <FormField label="Assigned Sales Rep">
              <select
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className={inputBaseClass}
              >
                <option value="">Unassigned</option>
                {reps.map((rep) => (
                  <option key={rep._id} value={rep._id}>
                    {rep.name} ({rep.email})
                  </option>
                ))}
              </select>
            </FormField>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <Building2 className="h-4 w-4" />
            {submitting ? 'Saving...' : editingCompany ? 'Update Company' : 'Create Company'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
