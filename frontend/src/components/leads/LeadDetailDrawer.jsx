import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MessageSquarePlus, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { FormField, inputBaseClass } from '../ui/FormField';
import { LEAD_STAGES } from './LeadFormModal';
import { formatCurrencyCompact, formatDateShort } from '../../utils/formatters';

export function LeadDetailDrawer({
  lead,
  onClose,
  onLeadUpdated,
  onLeadDeleted,
  reps = [],
  canAssign = false,
  canDelete = false,
}) {
  const [noteText, setNoteText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!lead) return;
    setError('');
    setNoteText('');
    setFollowUpDate(
      lead.nextFollowUp ? new Date(lead.nextFollowUp).toISOString().slice(0, 10) : ''
    );
  }, [lead]);

  if (!lead) return null;

  const patchLead = async (payload) => {
    setError('');
    setSaving(true);
    try {
      const res = await api.put(`/leads/${lead._id}`, payload);
      onLeadUpdated(res.data.lead);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setError('');
    setSaving(true);
    try {
      const res = await api.post(`/leads/${lead._id}/notes`, { text: noteText.trim() });
      setNoteText('');
      onLeadUpdated(res.data.lead);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete lead "${lead.title}"?`)) return;
    try {
      await api.delete(`/leads/${lead._id}`);
      onLeadDeleted(lead._id);
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#E4E1D8] bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-[#EFECE4] px-6 py-4">
          <div className="pr-4">
            <div className="flex items-center gap-2">
              <Badge tone={lead.status === 'Converted' ? 'emerald' : 'gold'}>
                {lead.status}
              </Badge>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#111318]">
                {formatCurrencyCompact(lead.estimatedValue)}
              </span>
            </div>
            <h3 className="mt-1.5 text-base font-bold text-[#111318]">{lead.title}</h3>
            {lead.companyId && (
              <Link
                to={`/companies/${lead.companyId._id}`}
                className="text-xs font-medium text-[#B47B2B] hover:underline"
              >
                {lead.companyId.name} · {lead.companyId.location}
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5B616E] hover:bg-[#F0EEE8] hover:text-[#111318]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Pipeline Stage">
              <select
                disabled={saving}
                value={lead.status}
                onChange={(e) => patchLead({ status: e.target.value })}
                className={inputBaseClass}
              >
                {LEAD_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </FormField>

            {canAssign ? (
              <FormField label="Assigned Sales Rep">
                <select
                  disabled={saving}
                  value={lead.assignedTo?._id || ''}
                  onChange={(e) => patchLead({ assignedTo: e.target.value || null })}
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
            ) : (
              <FormField label="Assigned Representative">
                <input
                  type="text"
                  disabled
                  value={lead.assignedTo?.name || 'Unassigned'}
                  className={inputBaseClass}
                />
              </FormField>
            )}
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4">
            <div className="flex-1">
              <FormField label="Schedule Follow-Up Date">
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => patchLead({ nextFollowUp: followUpDate || null })}
            >
              <Calendar className="h-3.5 w-3.5" />
              Update Date
            </Button>
          </div>

          {lead.contactId && (
            <div className="rounded-xl border border-[#EFECE4] p-4 text-xs">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#5B616E]">
                Primary Stakeholder
              </div>
              <div className="mt-1 font-semibold text-[#111318]">
                {lead.contactId.firstName} {lead.contactId.lastName} ·{' '}
                <span className="font-normal text-[#5B616E]">{lead.contactId.designation}</span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#5B616E]">
                {lead.contactId.email} {lead.contactId.phone ? `· ${lead.contactId.phone}` : ''}
              </div>
            </div>
          )}

          {/* Notes Section */}
          <div className="space-y-3 border-t border-[#EFECE4] pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5B616E]">
              Notes &amp; Interactions ({lead.notes?.length || 0})
            </h4>

            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={2}
                placeholder="Record call summary, objection, or next step..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className={inputBaseClass}
              />
              <div className="flex justify-end">
                <Button size="sm" type="submit" disabled={saving || !noteText.trim()}>
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add Note
                </Button>
              </div>
            </form>

            <div className="space-y-2.5">
              {(lead.notes || []).length === 0 ? (
                <p className="text-xs text-[#8E94A0]">No interaction notes recorded yet.</p>
              ) : (
                lead.notes.map((note) => (
                  <div
                    key={note._id}
                    className="rounded-lg border border-[#F0EEE8] bg-[#FAF9F6] p-3 text-xs"
                  >
                    <p className="leading-relaxed text-[#111318]">{note.text}</p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#5B616E]">
                      <span>{note.author?.name || 'Team Member'}</span>
                      <span className="font-mono">{formatDateShort(note.createdAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {canDelete && (
          <footer className="border-t border-[#EFECE4] px-6 py-3">
            <Button size="sm" variant="danger" onClick={handleDelete}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete Lead
            </Button>
          </footer>
        )}
      </div>
    </div>
  );
}
