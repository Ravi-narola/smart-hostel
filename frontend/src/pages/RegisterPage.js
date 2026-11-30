
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiPhone, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { authAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import AuthShell, {
  AuthError, Spinner, submitBtnClass, passwordProblem,
} from '../components/auth/AuthShell';

const INITIAL = {
  username: '', email: '', mobileNumber: '', password: '', confirmPassword: '',
};

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const username = form.username.trim();
    const email = form.email.trim();

    if (!username || !email || !form.password) {
      return 'Username, email and password are required.';
    }
    if (username.length < 3 || username.length > 50) {
      return 'Username must be 3 to 50 characters.';
    }
    if (!/^[A-Za-z0-9._-]+$/.test(username)) {
      return 'Username can only contain letters, numbers, dot, dash and underscore.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Enter a valid email address.';
    }
    if (form.mobileNumber.trim() && !/^[0-9+\- ]{7,15}$/.test(form.mobileNumber.trim())) {
      return 'Enter a valid mobile number.';
    }
    const pwProblem = passwordProblem(form.password);
    if (pwProblem) return pwProblem;
    if (form.password !== form.confirmPassword) {
      return 'Passwords do not match.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await authAPI.register({
        username: form.username.trim(),
        email: form.email.trim(),
        mobileNumber: form.mobileNumber.trim(),
        password: form.password,
      });

      // registration also logs the user in
      login(data);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Register as a student to use the hostel portal"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-white font-semibold underline">
            Sign in
          </Link>
        </>
      }
    >
      <AuthError message={error} />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="form-label">Username / Student ID</label>
          <div className="relative">
            <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="Your Student ID (as given by the hostel)"
              value={form.username}
              onChange={set('username')}
              autoComplete="username"
              autoFocus
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Use the Student ID or email the hostel office has on record, so your
            attendance, fees and leaves show up in your portal.
          </p>
        </div>

        <div>
          <label className="form-label">Email</label>
          <div className="relative">
            <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type="email"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="you@example.com"
              value={form.email}
              onChange={set('email')}
              autoComplete="email"
            />
          </div>
        </div>

        <div>
          <label className="form-label">
            Mobile <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <div className="relative">
            <FiPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type="tel"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="9876543210"
              value={form.mobileNumber}
              onChange={set('mobileNumber')}
              autoComplete="tel"
            />
          </div>
        </div>

        <div>
          <label className="form-label">Password</label>
          <div className="relative">
            <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type={showPw ? 'text' : 'password'}
              className="form-input"
              style={{ paddingLeft: '44px', paddingRight: '44px' }}
              placeholder="At least 8 characters, letters + numbers"
              value={form.password}
              onChange={set('password')}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="form-label">Confirm password</label>
          <div className="relative">
            <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type={showPw ? 'text' : 'password'}
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              autoComplete="new-password"
            />
          </div>
        </div>

        <button type="submit" disabled={loading} className={submitBtnClass}>
          {loading ? <Spinner text="Creating account..." /> : 'Create Account'}
        </button>
      </form>
    </AuthShell>
  );
}
