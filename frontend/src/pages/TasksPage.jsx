import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocketNotifications } from '../context/SocketContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { inputBaseClass } from '../components/ui/FormField';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { formatDateShort } from '../utils/formatters';

const STATUS_TABS = ['All', 'Pending', 'In Progress', 'Overdue', 'Completed'];

const STATUS_TONES = {
  Pending: 'gold',
  'In Progress': 'amber',
  Overdue: 'crimson',
  Completed: 'emerald',
};

const PRIORITY_TONES = {
  High: 'crimson',
  Medium: 'gold',
  Low: 'neutral',
};

export function TasksPage() {
  const { hasRole } = useAuth();
  const { refreshUnread } = useSocketNotifications();
  const canAssign = hasRole('Admin', 'Sales Manager');

  const [tasks, setTasks] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [companies, setCompanies] = useState([]);
  const [leads, setLeads] = useState([]);
  const [reps, setReps] = useState([]);

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api.get('/companies', { params: { limit: 50 } }).then((r) => setCompanies(r.data.companies || [])).catch(() => {});
    api.get('/leads', { params: { limit: 50 } }).then((r) => setLeads(r.data.leads || [])).catch(() => {});
    if (canAssign) {
      api
        .get('/users', { params: { role: 'Sales Representative', limit: 50 } })
        .then((r) => setReps(r.data.users || []))
        .catch(() => {});
    }
  }, [canAssign]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks', {
        params: {
          limit: 50,
          ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
          ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
        },
      });
      setTasks(res.data.tasks || []);
      setStatusCounts(res.data.statusCounts || {});
      refreshUnread();
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, refreshUnread]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      const res = await api.put(`/tasks/${editingTask._id}`, payload);
      setBanner({ type: 'success', message: res.data.message });
    } else {
      const res = await api.post('/tasks', payload);
      setBanner({ type: 'success', message: res.data.message });
    }
    fetchTasks();
  };

  const handleMarkComplete = async (task) => {
    try {
      await api.put(`/tasks/${task._id}`, { status: 'Completed' });
      setBanner({ type: 'success', message: `Marked "${task.title}" completed.` });
      fetchTasks();
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      const res = await api.delete(`/tasks/${task._id}`);
      setBanner({ type: 'success', message: res.data.message });
      fetchTasks();
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">
              Follow-Up Tasks
            </h1>
            <Badge tone="gold" mono>
              EXECUTION QUEUE
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Manage sales follow-ups, track overdue items, and stay ahead of due dates.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      <AlertBanner
        type={banner?.type}
        message={banner?.message}
        onClose={() => setBanner(null)}
      />

      {/* Status Tabs & Search */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count =
                tab === 'All'
                  ? Object.values(statusCounts).reduce((a, b) => a + b, 0)
                  : statusCounts[tab] || 0;
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    active
                      ? 'bg-[#111318] text-white'
                      : 'bg-[#F7F6F2] text-[#5B616E] hover:bg-[#EFECE4] hover:text-[#111318]'
                  }`}
                >
                  <span>{tab}</span>
                  <span className="font-mono text-[10px] opacity-80">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E94A0]" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={`${inputBaseClass} pl-9`}
            />
          </div>
        </div>
      </Card>

      {/* Tasks List */}
      <Card noPadding>
        {loading ? (
          <LoadingSpinner label="Loading follow-up tasks..." />
        ) : tasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CheckSquare}
              title="No tasks in this view"
              description="Create a follow-up task linked to a company or lead."
            />
          </div>
        ) : (
          <div className="divide-y divide-[#F0EEE8]">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-[#FAF9F6]"
              >
                <div className="min-w-[260px] flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        task.status === 'Completed'
                          ? 'text-[#5B616E] line-through'
                          : 'text-[#111318]'
                      }`}
                    >
                      {task.title}
                    </span>
                    <Badge tone={STATUS_TONES[task.status] || 'neutral'}>{task.status}</Badge>
                    <Badge tone={PRIORITY_TONES[task.priority] || 'neutral'}>
                      {task.priority}
                    </Badge>
                  </div>
                  {task.description && (
                    <p className="text-xs text-[#5B616E]">{task.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5B616E]">
                    {task.companyId && (
                      <Link
                        to={`/companies/${task.companyId._id}`}
                        className="inline-flex items-center gap-1 font-medium text-[#111318] hover:text-[#B47B2B]"
                      >
                        <Building2 className="h-3 w-3 text-[#B47B2B]" />
                        {task.companyId.name}
                      </Link>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="h-3 w-3" />
                      Due {formatDateShort(task.dueDate)}
                    </span>
                    <span>Owner: {task.assignedTo?.name || '—'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {task.status !== 'Completed' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkComplete(task)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" />
                      Complete
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(task)}>
                    <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        editingTask={editingTask}
        companies={companies}
        leads={leads}
        reps={reps}
        canAssign={canAssign}
      />
    </div>
  );
}
