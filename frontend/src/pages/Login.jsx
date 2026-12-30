import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FaEye, FaEyeSlash, FaSpinner, FaUser, FaLock, FaTruck, FaLandmark, FaShieldAlt, FaArrowRight } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { updatePageSEO } from '../utils/seo';
import AuthLayout from '../components/AuthLayout';

const ROLES = [
  { id: 'user', name: 'Citizen', Icon: FaUser, badge: 'Doorstep Recycling', portalDesc: 'Doorstep scrap pickup & instant UPI cash rewards', destination: '/dashboard', defaultEmail: 'user@ecoreward.com' },
  { id: 'driver', name: 'Driver', Icon: FaTruck, badge: 'EV Fleet Partner', portalDesc: 'Route pickups, QR weighing & daily logistics earnings', destination: '/driver', defaultEmail: 'driver@ecoreward.com' },
  { id: 'municipality', name: 'Municipal', Icon: FaLandmark, badge: 'Ward SWM Admin', portalDesc: 'Zonal waste command, GIS heatmap & grievance hub', destination: '/municipality/dashboard', defaultEmail: 'municipality@ecoreward.com' },
  { id: 'admin', name: 'Admin HQ', Icon: FaShieldAlt, badge: '38 Districts HQ', portalDesc: 'Centralized state recycling analytics & ESG control', destination: '/admin', defaultEmail: 'admin@ecoreward.com' }
];

const Login = () => {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('user');
  const [emailOrPhone, setEmailOrPhone] = useState(ROLES[0].defaultEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const activeRole = ROLES.find(r => r.id === selectedRole) || ROLES[0];

  useEffect(() => {
    updatePageSEO({
      title: 'Login to EcoReward | Citizen, Driver & Municipal Portal',
      description: 'Sign in to EcoReward to manage doorstep scrap pickups, check EcoPoints wallet balance, track live EV drivers, and redeem instant UPI cashback.',
      canonicalUrl: 'https://eco-liart-eta.vercel.app/login',
      keywords: 'EcoReward login, citizen portal, scrap collection login, driver portal, waste management Tamil Nadu'
    });
  }, []);

  const handleRoleChange = (roleId) => {
    setSelectedRole(roleId);
    setError('');
    const target = ROLES.find(r => r.id === roleId) || ROLES[0];
    setEmailOrPhone(target.defaultEmail);
    setPassword('');
  };

  const routeByRole = (role) => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'driver') navigate('/driver');
    else if (role === 'municipality') navigate('/municipality/dashboard');
    else navigate('/dashboard');
  };

  const handleLoginSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    if (!emailOrPhone.trim()) { setError('Please enter your email or mobile number.'); return; }
    if (!password) { setError('Please enter your password.'); return; }

    setLoading(true);
    try {
      const res = await login(emailOrPhone.trim(), password, selectedRole);
      setLoading(false);
      if (res.success) {
        addToast(`Welcome back, ${res.user.name || activeRole.name}!`, 'success', 'Login Successful');
        routeByRole(res.user.role || selectedRole);
      } else {
        setError(res.message || 'Invalid credentials. Please verify your email or password.');
      }
    } catch {
      setLoading(false);
      setError('Authentication failed. Please verify credentials and try again.');
    }
  };

  const inputClass = 'eco-auth-input w-full rounded-[14px] py-3 pr-4 text-sm font-medium outline-none transition-all';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-[#3D4F45]';

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage pickups, rewards, and your eco impact."
      badge="Secure Access"
      sideTitle="One platform for every EcoReward role."
      sideText="Citizens, drivers, municipalities, and admins get dedicated workflows on the same smart recycling network."
      sidePoints={[
        { title: 'Role-based portals', text: 'Switch roles to access the right dashboard and tools instantly.' },
        { title: 'Real-time operations', text: 'Track pickups, rewards, and field activity with live updates.' },
        { title: 'Built for Tamil Nadu', text: 'Designed for district-scale waste management and circular rewards.' },
      ]}
      backgroundImage="/images/eco_sprout_auth_bg.jpg"
    >
      <div className="space-y-4">
        <div>
          <p className={labelClass}>Select portal</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ROLES.map((role) => {
              const Icon = role.Icon;
              const selected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleChange(role.id)}
                  aria-pressed={selected}
                  className={`group flex flex-col items-center justify-center gap-1.5 rounded-[14px] border px-2 py-2 text-[11px] font-semibold transition-all ${
                    selected
                      ? 'border-[#0B2A1E] bg-[#0B2A1E] text-white shadow-[0_12px_24px_-14px_rgba(11,42,30,0.8)]'
                      : 'border-[#D8E2D9] bg-white text-[#42554A] hover:border-[#B9CDBF] hover:bg-[#F7FAF5]'
                  }`}
                >
                  <Icon className={`text-[15px] ${selected ? 'text-[#D7F27C]' : 'text-[#7C8F84] group-hover:text-[#0D7A52]'}`} aria-hidden="true" />
                  <span className="max-w-full truncate leading-none">{role.name}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[11px] font-medium text-[#5B6B62]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0D7A52]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0D7A52]" aria-hidden="true" />
              {activeRole.name} Portal
            </span>
            <span className="text-[#C3D0C6]" aria-hidden="true">/</span>
            <span>{activeRole.badge}</span>
          </p>
        </div>

        {error && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[14px] border border-[#F2CFCF] bg-[#FDF2F2] p-3 text-center text-xs font-medium text-[#9B2C2C]"
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-3.5">
          <div>
            <label htmlFor="login-identifier" className={labelClass}>Email or mobile</label>
            <div className="relative">
              <FaUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#8A9A90]" aria-hidden="true" />
              <input
                id="login-identifier"
                name="username"
                type="text"
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                placeholder="Enter email or mobile number"
                autoComplete="username"
                required
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className={labelClass}>Password</label>
            <div className="relative">
              <FaLock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#8A9A90]" aria-hidden="true" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                data-lpignore="true"
                required
                className={`${inputClass} pl-10 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="touch-target absolute right-2 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-lg p-1.5 text-[#73847A] transition-colors hover:text-[#0B2A1E]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs text-[#5B6B62]">
            <label htmlFor="rememberMe" className="flex cursor-pointer select-none items-center gap-2">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#C3D0C6] accent-[#0D7A52]"
              />
              <span>Remember me</span>
            </label>
            <Link to="/forgot-password" className="font-medium text-[#0D7A52] underline-offset-4 transition-colors hover:text-[#0B2A1E] hover:underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group flex w-full items-center justify-between gap-3 rounded-[14px] bg-[#0B2A1E] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_36px_-22px_rgba(11,42,30,0.9)] transition-all hover:bg-[#143B2C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <span className="flex items-center gap-2.5">
                <FaSpinner className="animate-spin text-[#D7F27C]" aria-hidden="true" />
                <span>Signing in...</span>
              </span>
            ) : (
              <span>Sign In</span>
            )}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D7F27C] text-[11px] text-[#0B2A1E] transition-transform group-hover:translate-x-0.5">
              {loading ? <FaSpinner className="animate-spin" aria-hidden="true" /> : <FaArrowRight aria-hidden="true" />}
            </span>
          </button>
        </form>

        <p className="text-center text-sm text-[#5B6B62]">
          New to EcoReward?{' '}
          <Link to="/signup" className="font-semibold text-[#0D7A52] underline-offset-4 transition-colors hover:text-[#0B2A1E] hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Login;
