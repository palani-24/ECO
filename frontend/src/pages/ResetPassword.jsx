import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { FaLock, FaKey, FaEye, FaEyeSlash, FaCheckCircle, FaSpinner, FaArrowLeft, FaArrowRight } from 'react-icons/fa';
import { motion } from 'framer-motion';
import api from '../utils/api';
import { updatePageSEO } from '../utils/seo';
import AuthLayout from '../components/AuthLayout';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    updatePageSEO({
      title: 'Set New Password | EcoReward Platform',
      description: 'Set a new secure password for your EcoReward account.',
      canonicalUrl: 'https://eco-liart-eta.vercel.app/reset-password'
    });
    const token = searchParams.get('token');
    if (token) setResetToken(token);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!resetToken.trim()) return setError('Please provide the reset security token.');
    if (newPassword.length < 8) return setError('Password must be at least 8 characters.');

    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { resetToken, newPassword });
      if (res.data?.success) {
        setSuccess('Password updated successfully! Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(res.data?.message || 'Unable to reset the password. The link may be invalid or expired.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset the password. The link may be invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'eco-auth-input w-full rounded-[14px] py-3 pr-10 text-sm font-medium outline-none transition-all';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-[#3D4F45]';
  const submitClass = 'flex w-full items-center justify-between gap-3 rounded-[14px] bg-[#0B2A1E] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_-22px_rgba(11,42,30,0.9)] transition-all hover:bg-[#143B2C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <AuthLayout
      title="Set new password"
      subtitle="Use your reset token and choose a new secure password."
      badge="Password Reset"
      sideTitle="Secure your account in one step."
      sideText="Create a new password and return to your EcoReward dashboard with full access restored."
      sidePoints={[
        { title: 'Token-based reset', text: 'Paste the token you received or follow the link from recovery.' },
        { title: 'Quick return', text: 'After reset, you’ll be redirected to sign in automatically.' },
      ]}
      backgroundImage="/images/eco_reset_bg.jpg"
      maxWidth="max-w-[440px]"
    >
      <div className="space-y-5">
        <Link to="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B6B62] transition-colors hover:text-[#0B2A1E]">
          <FaArrowLeft className="text-[10px]" aria-hidden="true" /> Back to Login
        </Link>

        {error && <motion.div role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="rounded-[14px] border border-[#F2CFCF] bg-[#FDF2F2] p-3 text-center text-xs font-medium text-[#9B2C2C]">{error}</motion.div>}
        {success && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-2 rounded-[14px] border border-[#CBE6D6] bg-[#F1FAF4] p-3.5 text-center text-xs font-semibold text-[#0B4D35]">
            <FaCheckCircle className="text-[#0D7A52]" aria-hidden="true" /><span>{success}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-token" className={labelClass}>Reset token</label>
            <div className="relative">
              <input id="reset-token" type="text" value={resetToken} onChange={(e) => setResetToken(e.target.value)} placeholder="Paste reset token" required className={`${inputClass} font-mono text-[13px]`} />
              <FaKey className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="reset-new-password" className={labelClass}>New password</label>
            <div className="relative">
              <input id="reset-new-password" type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 8 characters" required className={`${inputClass} pr-11`} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#73847A] transition-colors hover:text-[#0B2A1E]" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className={submitClass}>
            {loading ? <span className="flex items-center gap-2.5"><FaSpinner className="animate-spin text-[#D7F27C]" aria-hidden="true" /><span>Updating...</span></span> : <span>Update Password</span>}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D7F27C] text-[11px] text-[#0B2A1E]">
              {loading ? <FaSpinner className="animate-spin" aria-hidden="true" /> : <FaArrowRight aria-hidden="true" />}
            </span>
          </button>
        </form>

        <p className="text-center text-sm text-[#5B6B62]">
          Back to <Link to="/login" className="font-semibold text-[#0D7A52] underline-offset-4 transition-colors hover:text-[#0B2A1E] hover:underline">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
