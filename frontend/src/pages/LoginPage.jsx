import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { FormField, inputBaseClass } from '../components/ui/FormField';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to MarketPulse"
      subtitle="Access your role-scoped revenue intelligence workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AlertBanner type="error" message={serverError} onClose={() => setServerError('')} />

        <FormField label="Work Email" required error={errors.email}>
          <input
            type="email"
            autoComplete="email"
            placeholder="name@marketpulse.io"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <FormField label="Password" required error={errors.password}>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={`${inputBaseClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B616E] hover:text-[#111318]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <Button type="submit" className="w-full" disabled={submitting}>
          <LogIn className="h-4 w-4" />
          {submitting ? 'Authenticating...' : 'Sign In'}
        </Button>

        <div className="border-t border-[#F0EEE8] pt-4 text-center text-xs text-[#5B616E]">
          New to MarketPulse?{' '}
          <Link to="/register" className="font-semibold text-[#B47B2B] hover:underline">
            Create an account
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
