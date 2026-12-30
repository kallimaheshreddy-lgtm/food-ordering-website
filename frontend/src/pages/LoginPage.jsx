import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SignIn } from '@clerk/react';
import { Eye, EyeOff, Flame, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CLERK_APP_ID, isClerkEnabled } from '../config/clerk';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (isClerkEnabled) {
    return (
      <div className="flex min-h-[82vh] items-center justify-center bg-gradient-to-br from-white via-brand-50/40 to-orange-100/30 px-4 py-12">
        <SignIn
          routing="path"
          path="/login"
          signUpUrl="/register"
          forceRedirectUrl={redirectTo}
        />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await login({ email: form.email.trim(), password: form.password });
      showToast(res.message);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center bg-gradient-to-br from-white via-brand-50/40 to-orange-100/30 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white p-8 shadow-elevated sm:p-10">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-obsidian-950 text-brand-500">
            <Flame className="h-6 w-6 fill-brand-500" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-obsidian-950">
            Welcome Back
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            Sign in to order your favorites & track deliveries.
          </p>
        </div>

        <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-brand-900">
          <strong>Clerk Ready:</strong> Add your <code>VITE_CLERK_PUBLISHABLE_KEY</code> from app{' '}
          <code>{CLERK_APP_ID}</code> into <code>frontend/.env</code> (and{' '}
          <code>CLERK_SECRET_KEY</code> in <code>backend/.env</code>) to activate Clerk sign-in.
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Email Address</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-obsidian-800">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-brand-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input-field pr-11"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-obsidian-800"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          New to FOODIE HUB?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
