import { ClipboardList, LogOut, ShieldCheck, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';

export function AccountPage() {
  const { user, isAdmin, logout, updateProfile } = useAuth();
  const { addToast, notifyDataChange } = useStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      notifyDataChange();
      addToast({
        title: 'Profile Updated',
        message: 'Your account details have been saved to PostgreSQL.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Update Failed',
        message: err.message || 'Unable to update profile.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    addToast({
      title: 'Signed Out',
      message: 'You have been signed out safely.',
      variant: 'info',
    });
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile details and inspect your orders.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Profile Summary & Shortcuts */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardBody className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <User className="h-8 w-8" />
              </div>
              <h2 className="mt-3 text-lg font-bold text-slate-900">{user.name}</h2>
              <p className="text-xs text-slate-500">{user.email}</p>
              <div className="mt-3 flex gap-2">
                <Badge variant="success">{user.role === 'admin' ? 'Administrator' : 'Customer'}</Badge>
                <Badge variant="teal">{user.id}</Badge>
              </div>

              <div className="mt-6 w-full space-y-2.5 border-t border-slate-100 pt-5">
                <Link to="/orders" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <ClipboardList className="h-4 w-4 text-teal-600" />
                    View Order History
                  </Button>
                </Link>

                {isAdmin && (
                  <Link to="/admin" className="block">
                    <Button variant="navy" className="w-full justify-start">
                      <ShieldCheck className="h-4 w-4 text-teal-400" />
                      Open Admin Dashboard
                    </Button>
                  </Link>
                )}

                <Button
                  variant="ghost"
                  className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Account Settings Form */}
        <div className="lg:col-span-8">
          <Card>
            <CardHeader
              title="Account Settings"
              subtitle="Saved in PostgreSQL and used as defaults during checkout"
            />
            <CardBody>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <Input
                  label="Phone Number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <Input
                  label="Default Delivery Address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />

                <div className="flex justify-end pt-2">
                  <Button type="submit" loading={saving}>
                    Save Account Settings
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
