import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../../services/api';

const AureliaContext = createContext(null);

const SESSION_KEY = 'aurelia_demo_session_id';
const COMPANY_KEY = 'aurelia_demo_company_id';

function createSessionId() {
  return `sess-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-4)}`;
}

export function AureliaProvider({ children }) {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    () => sessionStorage.getItem(COMPANY_KEY) || ''
  );
  const [sessionId, setSessionId] = useState(() => {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const fresh = createSessionId();
    sessionStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  });
  const [lastEvent, setLastEvent] = useState(null);
  const [eventLog, setEventLog] = useState([]);

  useEffect(() => {
    api
      .get('/activities/demo-companies')
      .then((res) => {
        const list = res.data.companies || [];
        setCompanies(list);
        if (!sessionStorage.getItem(COMPANY_KEY) && list.length > 0) {
          setSelectedCompanyId(list[0]._id);
          sessionStorage.setItem(COMPANY_KEY, list[0]._id);
        }
      })
      .catch(() => {});
  }, []);

  const selectCompany = (id) => {
    setSelectedCompanyId(id);
    sessionStorage.setItem(COMPANY_KEY, id);
  };

  const startNewSession = () => {
    const fresh = createSessionId();
    sessionStorage.setItem(SESSION_KEY, fresh);
    setSessionId(fresh);
    return fresh;
  };

  const trackEvent = useCallback(
    async (eventType, page, metadata = {}, extra = {}) => {
      if (!selectedCompanyId) return null;
      try {
        const res = await api.post('/activities', {
          companyId: selectedCompanyId,
          eventType,
          page,
          sessionId,
          metadata,
          ...extra,
        });
        const entry = {
          id: res.data.activity?._id || Date.now(),
          eventType,
          page,
          duplicateSkipped: res.data.duplicateSkipped,
          repeatDetected: Boolean(res.data.repeatActivity),
          intentScore: res.data.intentSummary?.intentScore,
          intentTier: res.data.intentSummary?.intentTier,
          timestamp: new Date().toLocaleTimeString(),
        };
        setLastEvent(entry);
        setEventLog((prev) => [entry, ...prev].slice(0, 6));
        return res.data;
      } catch {
        return null;
      }
    },
    [selectedCompanyId, sessionId]
  );

  return (
    <AureliaContext.Provider
      value={{
        companies,
        selectedCompanyId,
        selectCompany,
        sessionId,
        startNewSession,
        lastEvent,
        eventLog,
        trackEvent,
      }}
    >
      {children}
    </AureliaContext.Provider>
  );
}

export function useAurelia() {
  const ctx = useContext(AureliaContext);
  if (!ctx) throw new Error('useAurelia must be used inside AureliaProvider');
  return ctx;
}
