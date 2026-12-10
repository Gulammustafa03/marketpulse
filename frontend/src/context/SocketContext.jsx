import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bell, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [liveToast, setLiveToast] = useState(null);

  const refreshUnread = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setRecentNotifications([]);
      return;
    }
    try {
      const res = await api.get('/notifications', { params: { limit: 10 } });
      setUnreadCount(res.data.unreadCount || 0);
      setRecentNotifications(res.data.notifications || []);
    } catch {
      // ignore background fetch errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    if (!isAuthenticated || !token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notification) => {
      setUnreadCount((c) => c + 1);
      setRecentNotifications((prev) => [notification, ...prev].slice(0, 10));
      setLiveToast(notification);
      setTimeout(() => {
        setLiveToast((current) => (current?._id === notification._id ? null : current));
      }, 6000);
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, token]);

  return (
    <SocketContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        recentNotifications,
        refreshUnread,
      }}
    >
      {children}

      {liveToast && (
        <div className="fixed bottom-5 right-5 z-50 w-80 rounded-xl border border-[#E8D5B5] bg-[#111318] p-4 text-xs text-white shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-[#E3BA78]">
              <Bell className="h-3.5 w-3.5" />
              <span>{liveToast.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 leading-relaxed text-gray-300">{liveToast.message}</p>
        </div>
      )}
    </SocketContext.Provider>
  );
}

export function useSocketNotifications() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocketNotifications must be used inside SocketProvider');
  return ctx;
}
