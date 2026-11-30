
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiUser, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { authAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import AuthShell, {
  AuthError, AuthSuccess, Spinner, submitBtnClass,
} from '../components/auth/AuthShell';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // e.g. "Password changed successfully" coming from the reset page
  const notice = location.state?.message || '';

  const [form, setForm] = useState({ username: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.username.trim() || !form.password) {
      setError('Username and password are required.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await authAPI.login(form.username.trim(), form.password);
      login(data);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your account to continue"
      footer={
        <>
          New student?{' '}
          <Link to="/register" className="text-white font-semibold underline">
            Create an account
          </Link>
        </>
      }
    >
      <AuthSuccess message={notice} />
      <AuthError message={error} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="form-label">Username or Email</label>

          <div className="relative">
            <FiUser
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none"
            />

            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="Enter your username or email"
              value={form.username}
              onChange={set('username')}
              autoComplete="username"
              autoFocus
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="form-label">Password</label>

            <Link
              to="/forgot-password"
              className="text-xs text-blue-600 hover:underline mb-1"
            >
              Forgot password?
            </Link>
          </div>

          <div className="relative">
            <FiLock
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none"
            />

            <input
              type={showPw ? 'text' : 'password'}
              className="form-input"
              style={{
                paddingLeft: '44px',
                paddingRight: '44px',
              }}
              placeholder="Enter your password"
              value={form.password}
              onChange={set('password')}
              autoComplete="current-password"
            />

            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? (
                <FiEyeOff className="w-4 h-4" />
              ) : (
                <FiEye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={submitBtnClass}
        >
          {loading ? <Spinner text="Signing in..." /> : 'Sign In'}
        </button>
      </form>
    </AuthShell>
  );
}
