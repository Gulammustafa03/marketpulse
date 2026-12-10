import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useSocketNotifications } from '../context/SocketContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AlertBanner } from '../components/ui/AlertBanner';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';

const TYPE_TONES = {
  HIGH_INTENT: 'emerald',
  LEAD_ASSIGNED: 'gold',
  LEAD_STATUS_CHANGED: 'amber',
  TASK_DUE: 'crimson',
  CAMPAIGN_TARGET: 'ink',
};

function getEntityPath(n) {
  if (!n.entityId) return null;
  if (n.entityType === 'Company') return `/companies/${n.entityId}`;
  if (n.entityType === 'Campaign') return `/campaigns/${n.entityId}`;
  if (n.entityType === 'Lead') return '/leads';
  if (n.entityType === 'Task') return '/tasks';
  return null;
}

export function NotificationsPage() {
  const { setUnreadCount, refreshUnread } = useSocketNotifications();
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications', {
        params: { unreadOnly: String(unreadOnly), limit: 50 },
      });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, setUnreadCount]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      await fetchNotifications();
      refreshUnread();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      fetchNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111318]">
              Notifications Center
            </h1>
            <Badge tone="emerald" mono>
              SOCKET.IO REAL-TIME
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Live alerts persisted in MongoDB for high-intent accounts, lead updates, due tasks, and campaigns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={unreadOnly ? 'primary' : 'outline'}
            onClick={() => setUnreadOnly((prev) => !prev)}
          >
            {unreadOnly ? 'Showing Unread' : 'Unread Only'}
          </Button>
          <Button size="sm" variant="outline" onClick={handleMarkAllRead}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </Button>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <Card noPadding>
        {loading ? (
          <LoadingSpinner label="Loading notification feed..." />
        ) : notifications.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Bell}
              title="All caught up"
              description="Real-time alerts will appear here automatically as sales and intent events occur."
            />
          </div>
        ) : (
          <div className="divide-y divide-[#F0EEE8]">
            {notifications.map((n) => {
              const linkPath = getEntityPath(n);
              return (
                <div
                  key={n._id}
                  className={`flex flex-wrap items-start justify-between gap-4 px-5 py-4 ${
                    n.isRead ? 'bg-white' : 'bg-[#FAF7F0]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#B47B2B]" />}
                      <Badge tone={TYPE_TONES[n.type] || 'neutral'} mono>
                        {n.type}
                      </Badge>
                      <span className="text-xs font-semibold text-[#111318]">{n.title}</span>
                    </div>
                    <p className="text-xs text-[#5B616E]">{n.message}</p>
                    <div className="flex items-center gap-3 text-[11px] text-[#8E94A0]">
                      <span className="font-mono">
                        {new Date(n.createdAt).toLocaleString('en-IN')}
                      </span>
                      {linkPath && (
                        <Link to={linkPath} className="font-medium text-[#B47B2B] hover:underline">
                          Open {n.entityType} →
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {!n.isRead && (
                      <Button size="sm" variant="ghost" onClick={() => handleMarkRead(n._id)}>
                        <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(n._id)}>
                      <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
