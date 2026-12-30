import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignUp } from '@clerk/react';
import { Eye, EyeOff, Flame, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CLERK_APP_ID, isClerkEnabled } from '../config/clerk';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (isClerkEnabled) {
    return (
      <div className="flex min-h-[82vh] items-center justify-center bg-gradient-to-br from-white via-brand-50/40 to-orange-100/30 px-4 py-12">
        <SignUp
          routing="path"
          path="/register"
          signInUrl="/login"
          forceRedirectUrl="/"
        />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8 || !/\d/.test(form.password)) {
      setError('Password must be at least 8 characters and include a number.');
      return;
    }
    setLoading(true);
    try {
      const res = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      showToast(res.message);
      navigate('/', { replace: true });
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
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <Flame className="h-6 w-6 fill-white" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-obsidian-950">
            Create Account
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            Join FOODIE HUB and enjoy exclusive coupons & fast checkout.
          </p>
        </div>

        <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-brand-900">
          <strong>Clerk Ready:</strong> Add your <code>VITE_CLERK_PUBLISHABLE_KEY</code> from app{' '}
          <code>{CLERK_APP_ID}</code> into <code>frontend/.env</code> to activate Clerk sign-up.
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Full Name *</label>
            <input
              required
              minLength={2}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-field"
              placeholder="Aarav Sharma"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
              Mobile Number (Optional)
            </label>
            <input
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
              className="input-field"
              placeholder="10-digit Indian mobile number"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Password *</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input-field pr-11"
                placeholder="Min 8 chars, include a number"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
              Confirm Password *
            </label>
            <input
              type="password"
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="input-field"
              placeholder="Re-enter password"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
