import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { FormField, inputBaseClass } from '../components/ui/FormField';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.password || form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        department: form.department.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your workspace account"
      subtitle="The first registered user becomes Admin; subsequent signups start as Sales Representative."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AlertBanner type="error" message={serverError} onClose={() => setServerError('')} />

        <FormField label="Full Name" required error={errors.name}>
          <input
            type="text"
            placeholder="e.g. Rohan Desai"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <FormField label="Work Email" required error={errors.email}>
          <input
            type="email"
            placeholder="rohan@company.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputBaseClass}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Phone" error={errors.phone}>
            <input
              type="text"
              placeholder="+91 98201 11003"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
          <FormField label="Department" error={errors.department}>
            <input
              type="text"
              placeholder="Enterprise Sales"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Password" required error={errors.password} hint="Min 6 characters">
            <input
              type="password"
              placeholder="Create password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
          <FormField label="Confirm Password" required error={errors.confirmPassword}>
            <input
              type="password"
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className={inputBaseClass}
            />
          </FormField>
        </div>

        <Button type="submit" variant="gold" className="w-full" disabled={submitting}>
          <UserPlus className="h-4 w-4" />
          {submitting ? 'Creating Account...' : 'Register Account'}
        </Button>

        <div className="border-t border-[#F0EEE8] pt-4 text-center text-xs text-[#5B616E]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#111318] hover:underline">
            Sign in instead
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
