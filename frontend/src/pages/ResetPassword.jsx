import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { FaLock, FaKey, FaEye, FaEyeSlash, FaCheckCircle, FaSpinner, FaArrowLeft } from 'react-icons/fa';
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

  const inputClass = 'w-full bg-white/8 hover:bg-white/12 focus:bg-white/12 border border-white/15 focus:border-emerald-400/70 rounded-xl py-3 px-4 text-white placeholder:text-white/45 text-sm outline-none transition-all';

  return (
    <AuthLayout
      title="Set New Password"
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
        <Link to="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-white/65 hover:text-white transition-colors">
          <FaArrowLeft className="text-[10px]" /> Back to Login
        </Link>

        {error && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-100 text-xs font-medium text-center">{error}</motion.div>}
        {success && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-400/25 text-emerald-100 text-xs font-semibold text-center flex items-center justify-center gap-2">
            <FaCheckCircle className="text-emerald-300" /><span>{success}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-white/55 mb-2">Reset Token</label>
            <div className="relative">
              <input type="text" value={resetToken} onChange={(e) => setResetToken(e.target.value)} placeholder="Paste reset token" required className={`${inputClass} pr-10 font-mono text-[13px]`} />
              <FaKey className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-white/55 mb-2">New Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 8 characters" required className={`${inputClass} pr-10`} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/55 hover:text-white p-1">
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><FaSpinner className="animate-spin" /><span>Updating...</span></> : <span>Update Password</span>}
          </button>
        </form>

        <p className="text-center text-sm text-white/65">
          Back to <Link to="/login" className="font-bold text-white hover:text-emerald-300 transition-colors">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
