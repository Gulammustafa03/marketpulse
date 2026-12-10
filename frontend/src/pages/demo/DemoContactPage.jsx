import { useState } from 'react';
import { Send } from 'lucide-react';
import { useAurelia } from './AureliaContext';
import { Button } from '../../components/ui/Button';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { FormField, inputBaseClass } from '../../components/ui/FormField';

export function DemoContactPage() {
  const { companies, selectedCompanyId, selectCompany, trackEvent } = useAurelia();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    designation: '',
    message: '',
    createLead: true,
  });
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!selectedCompanyId) {
      setAlert({ type: 'error', message: 'Please select a visitor company in the simulator bar.' });
      return;
    }
    if (!form.fullName.trim() || !form.email.trim()) {
      setAlert({ type: 'error', message: 'Full name and work email are required.' });
      return;
    }

    setSubmitting(true);
    const result = await trackEvent(
      'CONTACT_FORM',
      '/erp-demo/contact',
      { contactName: form.fullName.trim(), topic: form.message.trim() || 'ERP Demo Request' },
      {
        createLead: form.createLead,
        enquiry: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          designation: form.designation.trim(),
          message: form.message.trim(),
        },
      }
    );
    setSubmitting(false);

    if (result) {
      setAlert({
        type: 'success',
        message: result.createdLead
          ? 'Enquiry submitted! Activity logged and a new Lead was created in MarketPulse.'
          : 'Enquiry submitted and logged to MarketPulse activity timeline.',
      });
      setForm({
        fullName: '',
        email: '',
        phone: '',
        designation: '',
        message: '',
        createLead: true,
      });
    } else {
      setAlert({ type: 'error', message: 'Failed to submit enquiry.' });
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[#E7E2D6] bg-white p-6 shadow-xs sm:p-8">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B47B2B]">
          Request Enterprise Demo
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111318]">
          Speak With an AureliaERP Specialist
        </h1>
        <p className="mt-1 text-xs text-[#5B616E]">
          Submitting this form records a CONTACT_FORM activity in MarketPulse and can automatically
          generate a sales lead.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <AlertBanner type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

          <FormField label="Representing Company" required>
            <select
              value={selectedCompanyId}
              onChange={(e) => selectCompany(e.target.value)}
              className={inputBaseClass}
            >
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} — {c.location}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Your Name" required>
              <input
                type="text"
                placeholder="Priya Patel"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
            <FormField label="Designation">
              <input
                type="text"
                placeholder="IT Manager"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Work Email" required>
              <input
                type="email"
                placeholder="priya@abcjewellery.in"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
            <FormField label="Phone">
              <input
                type="text"
                placeholder="+91 98200 44103"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <FormField label="Project Requirements">
            <textarea
              rows={3}
              placeholder="Looking for multi-branch RFID vault inventory and karigar ledger..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <label className="flex items-center gap-2 text-xs font-medium text-[#111318]">
            <input
              type="checkbox"
              checked={form.createLead}
              onChange={(e) => setForm({ ...form, createLead: e.target.checked })}
              className="h-4 w-4 accent-[#B47B2B]"
            />
            Automatically create a Lead in MarketPulse upon submission
          </label>

          <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting Enquiry...' : 'Submit Enterprise Enquiry'}
          </Button>
        </form>
      </div>
    </div>
  );
}
