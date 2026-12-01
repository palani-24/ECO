import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaKey, FaSpinner, FaArrowLeft } from 'react-icons/fa';
import { motion } from 'framer-motion';
import api from '../utils/api';
import { updatePageSEO } from '../utils/seo';
import AuthLayout from '../components/AuthLayout';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devResetToken, setDevResetToken] = useState('');

  useEffect(() => {
    updatePageSEO({
      title: 'Reset Password | EcoReward Platform',
      description: 'Reset your EcoReward account password securely to regain access to your recycling wallet and pickups.',
      canonicalUrl: 'https://eco-liart-eta.vercel.app/forgot-password'
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDevResetToken('');
    setLoading(true);

    try {
      const res = await api.post('/auth/forgot-password', { email });
      // Always show the same message: the server intentionally avoids account
      // enumeration, so the UI must not imply that the address exists.
      setSuccess('If an account exists for that email, reset instructions have been sent. Please check your inbox.');
      // Local development convenience only: production never returns this value.
      if (res.data?.resetToken) setDevResetToken(res.data.resetToken);
    } catch {
      setError('Unable to request a reset right now. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'w-full eco-auth-input rounded-xl py-3 px-4 text-white placeholder:text-slate-400 text-sm font-semibold outline-none transition-all';

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your registered email to generate a secure reset token."
      badge="Account Recovery"
      sideTitle="Recover access without losing momentum."
      sideText="We’ll help you get back into your EcoReward account quickly so you can continue tracking pickups and rewards."
      sidePoints={[
        { title: 'Secure token flow', text: 'We email a time-limited reset link so only the mailbox owner can choose a new password.' },
        { title: 'Privacy first', text: 'We never reveal whether an email address is registered.' },
      ]}
      backgroundImage="/images/eco_forgot_bg.jpg"
      maxWidth="max-w-[440px]"
    >
      <div className="space-y-5">
        <Link to="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-white/65 hover:text-white transition-colors">
          <FaArrowLeft className="text-[10px]" /> Back to Login
        </Link>

        {error && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-100 text-xs font-medium text-center">{error}</motion.div>}

        {success && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-400/25 text-white space-y-3">
            <p className="text-sm font-semibold text-emerald-200">{success}</p>
            {devResetToken && (
              <div className="bg-black/20 p-3 rounded-xl border border-white/10 space-y-2">
                <p className="text-[10px] font-bold text-white/55 uppercase tracking-[0.14em]">Development-only reset token</p>
                <code className="block bg-black/25 text-emerald-300 p-2.5 rounded-lg text-xs font-mono break-all border border-white/5">{devResetToken}</code>
                <Link to={`/reset-password?token=${devResetToken}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-100 transition-colors">
                  <span>Continue to Reset Password</span><FaKey className="text-[10px]" />
                </Link>
              </div>
            )}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-white/55 mb-2">Registered Email</label>
            <div className="relative">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required className={`${inputClass} pr-10`} />
              <FaEnvelope className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" />
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><FaSpinner className="animate-spin" /><span>Generating...</span></> : <span>Send Reset Link</span>}
          </button>
        </form>

        <p className="text-center text-sm text-white/65">
          Remembered your password? <Link to="/login" className="font-bold text-white hover:text-emerald-300 transition-colors">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
