import { useEffect, useState } from 'react';
import { Megaphone, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { AlertBanner } from '../ui/AlertBanner';
import { FormField, inputBaseClass } from '../ui/FormField';

const SIZES = ['Small', 'Medium', 'Large'];
const STATUSES = ['Draft', 'Active', 'Completed'];

export function CampaignFormModal({ open, onClose, onSave, editingCampaign = null }) {
  const today = new Date().toISOString().slice(0, 10);
  const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    name: '',
    description: '',
    targetIndustry: 'Jewellery',
    targetLocation: 'India',
    targetCompanySizes: ['Medium', 'Large'],
    minIntentScore: 60,
    startDate: today,
    endDate: in30Days,
    status: 'Active',
  });
  const [matchedCompanies, setMatchedCompanies] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingCampaign) {
      setForm({
        name: editingCampaign.name || '',
        description: editingCampaign.description || '',
        targetIndustry: editingCampaign.targetIndustry || '',
        targetLocation: editingCampaign.targetLocation || '',
        targetCompanySizes: editingCampaign.targetCompanySizes || [],
        minIntentScore: editingCampaign.minIntentScore ?? 0,
        startDate: editingCampaign.startDate
          ? new Date(editingCampaign.startDate).toISOString().slice(0, 10)
          : today,
        endDate: editingCampaign.endDate
          ? new Date(editingCampaign.endDate).toISOString().slice(0, 10)
          : in30Days,
        status: editingCampaign.status || 'Draft',
      });
    } else {
      setForm({
        name: '',
        description: '',
        targetIndustry: 'Jewellery',
        targetLocation: 'India',
        targetCompanySizes: ['Medium', 'Large'],
        minIntentScore: 60,
        startDate: today,
        endDate: in30Days,
        status: 'Active',
      });
    }
  }, [open, editingCampaign, today, in30Days]);

  useEffect(() => {
    if (!open || editingCampaign) return;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const res = await api.post('/campaigns/preview-audience', {
          targetIndustry: form.targetIndustry,
          targetLocation: form.targetLocation,
          targetCompanySizes: form.targetCompanySizes,
          minIntentScore: form.minIntentScore,
        });
        const list = res.data.companies || [];
        setMatchedCompanies(list);
        setSelectedIds(list.map((c) => c._id));
      } catch {
        setMatchedCompanies([]);
      } finally {
        setPreviewLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [
    open,
    editingCampaign,
    form.targetIndustry,
    form.targetLocation,
    form.targetCompanySizes,
    form.minIntentScore,
  ]);

  const toggleSize = (size) => {
    setForm((prev) => ({
      ...prev,
      targetCompanySizes: prev.targetCompanySizes.includes(size)
        ? prev.targetCompanySizes.filter((s) => s !== size)
        : [...prev.targetCompanySizes, size],
    }));
  };

  const toggleCompanyId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerateCopy = async () => {
    setAiGenerating(true);
    try {
      const res = await api.post('/ai/campaign-generator', {
        name: form.name,
        targetIndustry: form.targetIndustry,
        targetLocation: form.targetLocation,
        targetCompanySizes: form.targetCompanySizes,
        minIntentScore: form.minIntentScore,
      });
      setForm((prev) => ({ ...prev, description: res.data.description || prev.description }));
    } catch (err) {
      setError(err.message);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Campaign name is required.');
      return;
    }
    if (form.endDate < form.startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        minIntentScore: Number(form.minIntentScore) || 0,
        ...(!editingCampaign ? { selectedCompanyIds: selectedIds } : {}),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title={editingCampaign ? `Edit Campaign · ${editingCampaign.name}` : 'Create ABM Campaign'}
      subtitle="Define audience criteria to dynamically match high-intent jewellery accounts"
    >
      <form onSubmit={handleSubmit} className="max-h-[78vh] space-y-4 overflow-y-auto pr-1">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <FormField label="Campaign Name" required>
              <input
                type="text"
                placeholder="e.g. Jewellery ERP High-Intent Push"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>
          </div>
          <FormField label="Status">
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
        </div>

        <FormField label="Campaign Objective">
          <div className="space-y-2">
            <textarea
              rows={2}
              placeholder="Describe offer, ERP modules promoted, and conversion goal..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputBaseClass}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={aiGenerating}
                onClick={handleGenerateCopy}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#B47B2B]" />
                {aiGenerating ? 'Generating Copy...' : 'Generate Copy with AI'}
              </Button>
            </div>
          </div>
        </FormField>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Target Industry">
            <input
              type="text"
              placeholder="Jewellery"
              value={form.targetIndustry}
              onChange={(e) => setForm({ ...form, targetIndustry: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Target Location">
            <input
              type="text"
              placeholder="India / Mumbai"
              value={form.targetLocation}
              onChange={(e) => setForm({ ...form, targetLocation: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Min Intent Score (0–100)">
            <input
              type="number"
              min="0"
              max="100"
              value={form.minIntentScore}
              onChange={(e) => setForm({ ...form, minIntentScore: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Target Company Size">
            <div className="flex flex-wrap gap-2 pt-1">
              {SIZES.map((sz) => {
                const checked = form.targetCompanySizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      checked
                        ? 'border-[#111318] bg-[#111318] text-white'
                        : 'border-[#E4E1D8] bg-white text-[#5B616E]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </FormField>

          <FormField label="Start Date" required>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="End Date" required>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        {!editingCampaign && (
          <div className="rounded-xl border border-[#E8D5B5] bg-[#FAF9F6] p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#111318]">
                <Sparkles className="h-3.5 w-3.5 text-[#B47B2B]" />
                Live Audience Preview ({selectedIds.length} of {matchedCompanies.length} selected)
              </span>
              {previewLoading && <span className="font-mono text-[11px] text-[#5B616E]">Matching...</span>}
            </div>

            {matchedCompanies.length === 0 ? (
              <p className="text-xs text-[#5B616E]">
                No companies match the current criteria. Try lowering the Minimum Intent Score or broadening location.
              </p>
            ) : (
              <div className="max-h-36 space-y-1.5 overflow-y-auto">
                {matchedCompanies.map((c) => (
                  <label
                    key={c._id}
                    className="flex items-center justify-between rounded-lg border border-[#EFECE4] bg-white px-3 py-2 text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c._id)}
                        onChange={() => toggleCompanyId(c._id)}
                        className="h-3.5 w-3.5 accent-[#B47B2B]"
                      />
                      <span className="font-medium text-[#111318]">{c.name}</span>
                      <span className="text-[#5B616E]">
                        ({c.location} · {c.companySize})
                      </span>
                    </span>
                    <Badge tone={c.intentScore >= 70 ? 'emerald' : 'gold'} mono>
                      {c.intentScore}
                    </Badge>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="gold" disabled={submitting}>
            <Megaphone className="h-4 w-4" />
            {submitting ? 'Saving...' : editingCampaign ? 'Update Campaign' : 'Launch Campaign'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
