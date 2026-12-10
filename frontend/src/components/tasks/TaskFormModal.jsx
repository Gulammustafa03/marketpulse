import { useEffect, useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { FormField, inputBaseClass } from '../ui/FormField';

const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed', 'Overdue'];

export function TaskFormModal({
  open,
  onClose,
  onSave,
  editingTask = null,
  companies = [],
  leads = [],
  reps = [],
  canAssign = false,
}) {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    title: '',
    description: '',
    companyId: '',
    leadId: '',
    assignedTo: '',
    dueDate: tomorrow,
    priority: 'Medium',
    status: 'Pending',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTask) {
      setForm({
        title: editingTask.title || '',
        description: editingTask.description || '',
        companyId: editingTask.companyId?._id || editingTask.companyId || '',
        leadId: editingTask.leadId?._id || editingTask.leadId || '',
        assignedTo: editingTask.assignedTo?._id || editingTask.assignedTo || '',
        dueDate: editingTask.dueDate
          ? new Date(editingTask.dueDate).toISOString().slice(0, 10)
          : tomorrow,
        priority: editingTask.priority || 'Medium',
        status: editingTask.status || 'Pending',
      });
    } else {
      setForm({
        title: '',
        description: '',
        companyId: '',
        leadId: '',
        assignedTo: '',
        dueDate: tomorrow,
        priority: 'Medium',
        status: 'Pending',
      });
    }
  }, [open, editingTask, tomorrow]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.dueDate) {
      setError('Task title and due date are required.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        companyId: form.companyId || null,
        leadId: form.leadId || null,
        assignedTo: canAssign ? form.assignedTo || null : undefined,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-lg"
      title={editingTask ? 'Edit Follow-Up Task' : 'Create Follow-Up Task'}
      subtitle="Schedule account outreach and receive real-time due-date alerts"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <FormField label="Task Title" required>
          <input
            type="text"
            placeholder="e.g. Follow up with ABC Jewellery IT Manager"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <FormField label="Notes / Instructions">
          <textarea
            rows={2}
            placeholder="Call agenda or quote revisions..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Due Date" required>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>

          <FormField label="Priority">
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className={inputBaseClass}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Associated Company">
            <select
              value={form.companyId}
              onChange={(e) => setForm({ ...form, companyId: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">None</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Associated Lead">
            <select
              value={form.leadId}
              onChange={(e) => setForm({ ...form, leadId: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">None</option>
              {leads.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.title}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {canAssign && (
            <FormField label="Assign To">
              <select
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className={inputBaseClass}
              >
                <option value="">Self (Default)</option>
                {reps.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          {editingTask && (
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
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <CheckSquare className="h-4 w-4" />
            {submitting ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
