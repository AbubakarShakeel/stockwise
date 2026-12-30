import { Boxes, LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Card, CardBody } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';

export function LoginPage() {
  const { login } = useAuth();
  const { addToast, notifyDataChange } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      notifyDataChange();
      addToast({
        title: 'Welcome back',
        message: `Signed in as ${user.name}.`,
        variant: 'success',
      });
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="mb-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-teal-400">
          <Boxes className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Sign in to STOCKWISE
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Access your account, order history, and checkout.
        </p>
      </div>

      <Card>
        <CardBody className="p-6">
          {error && (
            <Alert variant="error" className="mb-4">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              placeholder="abubakar@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              <LogIn className="h-4 w-4" />
              Sign In
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-teal-600 hover:text-teal-700">
              Create Account
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
