import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import api from './services/api';
import { AppShell } from './components/layout/AppShell';
import { ModulePreviewPage } from './pages/ModulePreviewPage';

function App() {
  const [apiStatus, setApiStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/health')
      .then((res) => {
        if (active) {
          setApiStatus({ ...res.data, connected: res.data?.database?.status === 'connected' });
        }
      })
      .catch(() => {
        if (active) {
          setApiStatus({ connected: false, database: { status: 'unreachable' } });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      <AppShell apiStatus={apiStatus}>
        <Routes>
          <Route
            path="/"
            element={<ModulePreviewPage apiStatus={apiStatus} loading={loading} />}
          />
          <Route
            path="/companies"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="Companies Directory — Scheduled for Module 2"
              />
            }
          />
          <Route
            path="/contacts"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="Contacts Directory — Scheduled for Module 3"
              />
            }
          />
          <Route
            path="/leads"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="Leads Pipeline — Scheduled for Module 3"
              />
            }
          />
          <Route
            path="/campaigns"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="Marketing Campaigns — Scheduled for Module 6"
              />
            }
          />
          <Route
            path="/tasks"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="Follow-Up Tasks — Scheduled for Module 8"
              />
            }
          />
          <Route
            path="/notifications"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="Notifications Center — Scheduled for Module 8"
              />
            }
          />
          <Route
            path="/users"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="User Management — Scheduled for Module 1"
              />
            }
          />
          <Route
            path="/erp-demo"
            element={
              <ModulePreviewPage
                apiStatus={apiStatus}
                loading={loading}
                sectionTitle="AureliaERP Demo Microsite — Scheduled for Module 4"
              />
            }
          />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
