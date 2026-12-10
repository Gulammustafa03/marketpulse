import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import api from './services/api';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { ModulePreviewPage } from './pages/ModulePreviewPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { UserManagementPage } from './pages/UserManagementPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { CompanyDetailsPage } from './pages/CompanyDetailsPage';
import { ContactsPage } from './pages/ContactsPage';
import { LeadsPage } from './pages/LeadsPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { CampaignDetailsPage } from './pages/CampaignDetailsPage';
import { DashboardPage } from './pages/DashboardPage';
import { AureliaProvider } from './pages/demo/AureliaContext';
import { AureliaLayout } from './pages/demo/AureliaLayout';
import { DemoHomePage } from './pages/demo/DemoHomePage';
import { DemoProductPage } from './pages/demo/DemoProductPage';
import { DemoPricingPage } from './pages/demo/DemoPricingPage';
import { DemoAboutPage } from './pages/demo/DemoAboutPage';
import { DemoContactPage } from './pages/demo/DemoContactPage';

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function AppRoutes({ apiStatus, healthLoading }) {
  const wrapWithShell = (element, allowedRoles = null) => (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <AppShell apiStatus={apiStatus}>{element}</AppShell>
    </ProtectedRoute>
  );

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      <Route path="/" element={wrapWithShell(<DashboardPage />)} />
      <Route
        path="/roadmap"
        element={wrapWithShell(
          <ModulePreviewPage apiStatus={apiStatus} loading={healthLoading} />
        )}
      />
      <Route path="/profile" element={wrapWithShell(<ProfilePage />)} />
      <Route path="/users" element={wrapWithShell(<UserManagementPage />, ['Admin'])} />

      <Route path="/companies" element={wrapWithShell(<CompaniesPage />)} />
      <Route path="/companies/:id" element={wrapWithShell(<CompanyDetailsPage />)} />
      <Route path="/contacts" element={wrapWithShell(<ContactsPage />)} />
      <Route
        path="/leads"
        element={wrapWithShell(
          <LeadsPage />,
          ['Admin', 'Sales Manager', 'Sales Representative']
        )}
      />
      <Route
        path="/campaigns"
        element={wrapWithShell(
          <CampaignsPage />,
          ['Admin', 'Marketing Manager', 'Sales Manager']
        )}
      />
      <Route
        path="/campaigns/:id"
        element={wrapWithShell(
          <CampaignDetailsPage />,
          ['Admin', 'Marketing Manager', 'Sales Manager']
        )}
      />
      <Route
        path="/tasks"
        element={wrapWithShell(
          <ModulePreviewPage
            apiStatus={apiStatus}
            loading={healthLoading}
            sectionTitle="Follow-Up Tasks — Scheduled for Module 8"
          />,
          ['Admin', 'Sales Manager', 'Sales Representative']
        )}
      />
      <Route
        path="/notifications"
        element={wrapWithShell(
          <ModulePreviewPage
            apiStatus={apiStatus}
            loading={healthLoading}
            sectionTitle="Notifications Center — Scheduled for Module 8"
          />
        )}
      />
      <Route
        path="/erp-demo"
        element={
          <AureliaProvider>
            <AureliaLayout />
          </AureliaProvider>
        }
      >
        <Route index element={<DemoHomePage />} />
        <Route path="product" element={<DemoProductPage />} />
        <Route path="pricing" element={<DemoPricingPage />} />
        <Route path="about" element={<DemoAboutPage />} />
        <Route path="contact" element={<DemoContactPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  const [apiStatus, setApiStatus] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);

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
        if (active) setHealthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes apiStatus={apiStatus} healthLoading={healthLoading} />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
