import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaKey, FaSpinner, FaArrowLeft, FaArrowRight, FaCheckCircle } from 'react-icons/fa';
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

  const inputClass = 'eco-auth-input w-full rounded-[14px] py-3 pr-10 text-sm font-medium outline-none transition-all';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-[#3D4F45]';
  const alertErrorClass = 'rounded-[14px] border border-[#F2CFCF] bg-[#FDF2F2] p-3 text-center text-xs font-medium text-[#9B2C2C]';
  const submitClass = 'flex w-full items-center justify-between gap-3 rounded-[14px] bg-[#0B2A1E] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_-22px_rgba(11,42,30,0.9)] transition-all hover:bg-[#143B2C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <AuthLayout
      title="Forgot password"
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
        <Link to="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B6B62] transition-colors hover:text-[#0B2A1E]">
          <FaArrowLeft className="text-[10px]" aria-hidden="true" /> Back to Login
        </Link>

        {error && <motion.div role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={alertErrorClass}>{error}</motion.div>}

        {success && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 rounded-[18px] border border-[#CBE6D6] bg-[#F1FAF4] p-4">
            <p className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-[#0B4D35]">
              <FaCheckCircle className="mt-0.5 shrink-0 text-[#0D7A52]" aria-hidden="true" />
              <span>{success}</span>
            </p>
            {devResetToken && (
              <div className="space-y-2 rounded-[14px] border border-[#D8E2D9] bg-white p-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#73847A]">Development-only reset token</p>
                <code className="block break-all rounded-lg border border-[#E4ECE4] bg-[#F5F7F1] p-2.5 font-mono text-xs text-[#0B2A1E]">{devResetToken}</code>
                <Link to={`/reset-password?token=${devResetToken}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D7A52] transition-colors hover:text-[#0B2A1E]">
                  <span>Continue to Reset Password</span><FaKey className="text-[10px]" aria-hidden="true" />
                </Link>
              </div>
            )}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className={labelClass}>Registered email</label>
            <div className="relative">
              <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required className={inputClass} />
              <FaEnvelope className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" />
            </div>
          </div>

          <button type="submit" disabled={loading} className={submitClass}>
            {loading ? <span className="flex items-center gap-2.5"><FaSpinner className="animate-spin text-[#D7F27C]" aria-hidden="true" /><span>Generating...</span></span> : <span>Send Reset Link</span>}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D7F27C] text-[11px] text-[#0B2A1E]">
              {loading ? <FaSpinner className="animate-spin" aria-hidden="true" /> : <FaArrowRight aria-hidden="true" />}
            </span>
          </button>
        </form>

        <p className="text-center text-sm text-[#5B6B62]">
          Remembered your password? <Link to="/login" className="font-semibold text-[#0D7A52] underline-offset-4 transition-colors hover:text-[#0B2A1E] hover:underline">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
