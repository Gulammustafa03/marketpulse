import { useState } from 'react';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { FormField, inputBaseClass } from '../components/ui/FormField';
import { AlertBanner } from '../components/ui/AlertBanner';

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    department: user?.department || '',
  });
  const [profileAlert, setProfileAlert] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwAlert, setPwAlert] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileAlert(null);
    if (!profileForm.name.trim()) {
      setProfileAlert({ type: 'error', message: 'Full name cannot be empty.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', profileForm);
      setUser(res.data.user);
      setProfileAlert({ type: 'success', message: res.data.message || 'Profile updated.' });
    } catch (err) {
      setProfileAlert({ type: 'error', message: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwAlert(null);

    if (!pwForm.currentPassword || !pwForm.newPassword) {
      setPwAlert({ type: 'error', message: 'Please enter current and new password.' });
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwAlert({ type: 'error', message: 'New password must be at least 6 characters.' });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwAlert({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setSavingPw(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwAlert({ type: 'success', message: res.data.message });
    } catch (err) {
      setPwAlert({ type: 'error', message: err.message });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#111318]">Profile & Security</h1>
          <p className="mt-0.5 text-xs text-[#5B616E]">
            Manage your MarketPulse account details and authentication credentials.
          </p>
        </div>
        <Badge tone="gold" mono>
          {user?.role}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Account Details"
          subtitle="Update contact info visible to your sales & marketing team"
          action={<UserCheck className="h-4 w-4 text-[#B47B2B]" />}
        >
          <form onSubmit={handleProfileSave} className="space-y-4">
            <AlertBanner
              type={profileAlert?.type}
              message={profileAlert?.message}
              onClose={() => setProfileAlert(null)}
            />

            <FormField label="Email Address" hint="Managed by your administrator">
              <input type="email" value={user?.email || ''} disabled className={inputBaseClass} />
            </FormField>

            <FormField label="Full Name" required>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <FormField label="Phone">
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <FormField label="Department">
              <input
                type="text"
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <Button type="submit" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </Button>
          </form>
        </Card>

        <Card
          title="Change Password"
          subtitle="Passwords are hashed with bcrypt on the backend"
          action={<KeyRound className="h-4 w-4 text-[#B47B2B]" />}
        >
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <AlertBanner
              type={pwAlert?.type}
              message={pwAlert?.message}
              onClose={() => setPwAlert(null)}
            />

            <FormField label="Current Password" required>
              <input
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <FormField label="New Password" required hint="Minimum 6 characters">
              <input
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <FormField label="Confirm New Password" required>
              <input
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className={inputBaseClass}
              />
            </FormField>

            <Button type="submit" variant="outline" disabled={savingPw}>
              <KeyRound className="h-4 w-4" />
              {savingPw ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
