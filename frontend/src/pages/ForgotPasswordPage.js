
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiKey, FiEye, FiEyeOff } from 'react-icons/fi';
import { authAPI } from '../api';
import AuthShell, {
  AuthError, AuthSuccess, Spinner, submitBtnClass, passwordProblem,
} from '../components/auth/AuthShell';

const RESEND_SECONDS = 60;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const sendOtp = async (e) => {
    if (e) e.preventDefault();

    if (!validEmail(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');
    setInfo('');

    try {
      const { data } = await authAPI.forgotPassword(email.trim());
      setInfo(data?.message || 'If this email is registered, an OTP has been sent.');
      setStep(2);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(err.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6 digit OTP sent to your email.');
      return;
    }

    const problem = passwordProblem(newPassword);
    if (problem) {
      setError(problem);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    setInfo('');

    try {
      const { data } = await authAPI.resetPassword(email.trim(), otp, newPassword);
      navigate('/login', {
        replace: true,
        state: { message: data?.message || 'Password changed successfully. You can login now.' },
      });
    } catch (err) {
      setError(err.message || 'Could not reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot password"
      subtitle={
        step === 1
          ? "Enter your account email and we'll send you a 6 digit OTP"
          : `Enter the OTP sent to ${email.trim()} and choose a new password`
      }
      footer={
        <Link to="/login" className="text-white font-semibold underline">
          ← Back to sign in
        </Link>
      }
    >
      <AuthSuccess message={info} />
      <AuthError message={error} />

      {step === 1 ? (
        <form onSubmit={sendOtp} className="space-y-4" noValidate>
          <div>
            <label className="form-label">Email</label>
            <div className="relative">
              <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              <input
                type="email"
                className="form-input"
                style={{ paddingLeft: '44px' }}
                placeholder="Your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className={submitBtnClass}>
            {loading ? <Spinner text="Sending OTP..." /> : 'Send OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={resetPassword} className="space-y-4" noValidate>
          <div>
            <label className="form-label">OTP</label>
            <div className="relative">
              <FiKey className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="form-input tracking-widest"
                style={{ paddingLeft: '44px' }}
                placeholder="6 digit code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                autoComplete="one-time-code"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="form-label">New password</label>
            <div className="relative">
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              <input
                type={showPw ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: '44px', paddingRight: '44px' }}
                placeholder="At least 8 characters, letters + numbers"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
            <label className="form-label">Confirm new password</label>
            <div className="relative">
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              <input
                type={showPw ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: '44px' }}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className={submitBtnClass}>
            {loading ? <Spinner text="Resetting..." /> : 'Reset Password'}
          </button>

          <div className="flex items-center justify-between text-sm pt-1">
            <button
              type="button"
              onClick={() => { setStep(1); setError(''); setInfo(''); setOtp(''); }}
              className="text-gray-500 hover:underline"
            >
              Change email
            </button>
            <button
              type="button"
              onClick={sendOtp}
              disabled={loading || cooldown > 0}
              className="text-blue-600 hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
