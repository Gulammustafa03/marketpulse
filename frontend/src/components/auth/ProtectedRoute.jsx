import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

export function ProtectedRoute({ children, allowedRoles = null }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner label="Verifying workspace session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card>
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#991B1B]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[#111318]">Access Restricted</h2>
                <Badge tone="crimson" mono>
                  403 RBAC
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5B616E]">
                Your current role (<span className="font-semibold text-[#111318]">{user.role}</span>)
                does not have permission to view this section. Permitted roles:{' '}
                <span className="font-mono text-[#111318]">{allowedRoles.join(', ')}</span>.
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return children;
}
