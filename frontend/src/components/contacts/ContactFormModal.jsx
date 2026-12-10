import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { FormField, inputBaseClass } from '../ui/FormField';

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  designation: '',
  companyId: '',
  isPrimary: false,
};

export function ContactFormModal({
  open,
  onClose,
  onSave,
  editingContact = null,
  companies = [],
  lockedCompanyId = '',
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingContact) {
      setForm({
        firstName: editingContact.firstName || '',
        lastName: editingContact.lastName || '',
        email: editingContact.email || '',
        phone: editingContact.phone || '',
        designation: editingContact.designation || '',
        companyId: editingContact.companyId?._id || editingContact.companyId || lockedCompanyId,
        isPrimary: Boolean(editingContact.isPrimary),
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        companyId: lockedCompanyId || companies[0]?._id || '',
      });
    }
  }, [open, editingContact, lockedCompanyId, companies]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.designation.trim()) {
      setError('First name, last name, email, and designation are required.');
      return;
    }
    if (!form.companyId) {
      setError('Please select an associated company.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        designation: form.designation.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save contact.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingContact ? 'Edit Contact' : 'Add Company Contact'}
      subtitle="Store decision-maker roles and direct communication channels"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="First Name" required>
            <input
              type="text"
              placeholder="Rahul"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
          <FormField label="Last Name" required>
            <input
              type="text"
              placeholder="Sharma"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Designation" required>
            <input
              type="text"
              placeholder="CEO / IT Manager"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
          <FormField label="Company" required>
            <select
              disabled={Boolean(lockedCompanyId)}
              value={form.companyId}
              onChange={(e) => setForm({ ...form, companyId: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">Select company...</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email" required>
            <input
              type="email"
              placeholder="rahul@company.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
          <FormField label="Phone">
            <input
              type="text"
              placeholder="+91 98200 44101"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#111318]">
          <input
            type="checkbox"
            checked={form.isPrimary}
            onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
            className="h-4 w-4 accent-[#B47B2B]"
          />
          Mark as primary stakeholder for this account
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Saving...' : editingContact ? 'Update Contact' : 'Create Contact'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
