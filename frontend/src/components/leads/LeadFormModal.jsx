import { useEffect, useState } from 'react';
import { Target } from 'lucide-react';
import api from '../../services/api';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { FormField, inputBaseClass } from '../ui/FormField';

export const LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
];

const INITIAL_FORM = {
  title: '',
  companyId: '',
  contactId: '',
  assignedTo: '',
  status: 'New',
  estimatedValue: 500000,
  source: 'Manual Entry',
  nextFollowUp: '',
  initialNote: '',
};

export function LeadFormModal({
  open,
  onClose,
  onSave,
  companies = [],
  reps = [],
  canAssign = false,
  lockedCompanyId = '',
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [companyContacts, setCompanyContacts] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      ...INITIAL_FORM,
      companyId: lockedCompanyId || companies[0]?._id || '',
    });
  }, [open, lockedCompanyId, companies]);

  useEffect(() => {
    if (!open || !form.companyId) {
      setCompanyContacts([]);
      return;
    }
    api
      .get('/contacts', { params: { companyId: form.companyId, limit: 50 } })
      .then((res) => setCompanyContacts(res.data.contacts || []))
      .catch(() => setCompanyContacts([]));
  }, [open, form.companyId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.companyId) {
      setError('Lead title and company are required.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        contactId: form.contactId || null,
        assignedTo: canAssign ? form.assignedTo || null : undefined,
        estimatedValue: Number(form.estimatedValue) || 0,
        nextFollowUp: form.nextFollowUp || null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to create lead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-xl"
      title="Create Sales Lead"
      subtitle="Link an opportunity to a target jewellery account and stakeholder"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <FormField label="Opportunity Title" required>
          <input
            type="text"
            placeholder="e.g. AureliaERP Multi-Store Rollout"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Company" required>
            <select
              disabled={Boolean(lockedCompanyId)}
              value={form.companyId}
              onChange={(e) => setForm({ ...form, companyId: e.target.value, contactId: '' })}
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

          <FormField label="Primary Contact">
            <select
              value={form.contactId}
              onChange={(e) => setForm({ ...form, contactId: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">Optional contact...</option>
              {companyContacts.map((ct) => (
                <option key={ct._id} value={ct._id}>
                  {ct.firstName} {ct.lastName} ({ct.designation})
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Pipeline Stage">
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputBaseClass}
            >
              {LEAD_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Est. Deal Value (INR)">
            <input
              type="number"
              min="0"
              step="50000"
              value={form.estimatedValue}
              onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Next Follow-Up">
            <input
              type="date"
              value={form.nextFollowUp}
              onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Source">
            <input
              type="text"
              placeholder="Pricing Enquiry / Outbound"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          {canAssign && (
            <FormField label="Assign Sales Rep">
              <select
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className={inputBaseClass}
              >
                <option value="">Unassigned</option>
                {reps.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}
        </div>

        <FormField label="Initial Interaction Note">
          <textarea
            rows={2}
            placeholder="Context from discovery call or enquiry..."
            value={form.initialNote}
            onChange={(e) => setForm({ ...form, initialNote: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <Target className="h-4 w-4" />
            {submitting ? 'Creating...' : 'Create Lead'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
