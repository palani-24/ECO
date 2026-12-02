import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FaEye, FaEyeSlash, FaSpinner } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { updatePageSEO } from '../utils/seo';
import AuthLayout from '../components/AuthLayout';

const ROLES = [
  { id: 'user', name: 'Citizen', icon: '🧑', badge: 'Doorstep Recycling', portalDesc: 'Doorstep scrap pickup & instant UPI cash rewards', destination: '/dashboard', defaultEmail: 'user@ecoreward.com' },
  { id: 'driver', name: 'Driver', icon: '🚚', badge: 'EV Fleet Partner', portalDesc: 'Route pickups, QR weighing & daily logistics earnings', destination: '/driver', defaultEmail: 'driver@ecoreward.com' },
  { id: 'municipality', name: 'Municipal', icon: '🏛️', badge: 'Ward SWM Admin', portalDesc: 'Zonal waste command, GIS heatmap & grievance hub', destination: '/municipality/dashboard', defaultEmail: 'municipality@ecoreward.com' },
  { id: 'admin', name: 'Admin HQ', icon: '👑', badge: '38 Districts HQ', portalDesc: 'Centralized state recycling analytics & ESG control', destination: '/admin', defaultEmail: 'admin@ecoreward.com' }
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

  const inputClass = 'w-full eco-auth-input rounded-xl py-3 px-4 text-white placeholder:text-slate-400 text-sm font-semibold outline-none transition-all';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-[0.14em] text-white/70 mb-2';

  return (
    <AuthLayout
      title="Welcome Back"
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
      <div className="space-y-5">
        <div>
          <p className={labelClass}>Select Portal</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-black/20 border border-white/10">
            {ROLES.map((role) => {
              const selected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleChange(role.id)}
                  aria-pressed={selected}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${selected ? 'bg-white text-slate-900 shadow-md' : 'text-white/75 hover:text-white hover:bg-white/8'}`}
                >
                  <span aria-hidden="true">{role.icon}</span>
                  <span className="truncate">{role.name}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-white/60 mt-2.5 text-center">
            <span className="font-semibold text-emerald-300">{activeRole.name} Portal</span> • {activeRole.badge}
          </p>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-100 text-xs font-medium text-center">
            {error}
          </motion.div>
        )}

        <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label htmlFor="login-identifier" className={labelClass}>Email or Mobile</label>
            <input id="login-identifier" name="username" type="text" value={emailOrPhone} onChange={(e) => setEmailOrPhone(e.target.value)} placeholder="Enter email or mobile number" autoComplete="username" required className={inputClass} />
          </div>

          <div>
            <label htmlFor="login-password" className={labelClass}>Password</label>
            <div className="relative">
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
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="touch-target absolute right-2 top-1/2 -translate-y-1/2 text-white/55 hover:text-white p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-white/70 gap-3">
            <label htmlFor="rememberMe" className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" id="rememberMe" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-white/10 accent-emerald-500" />
              <span>Remember me</span>
            </label>
            <Link to="/forgot-password" className="hover:text-white font-medium transition-colors">Forgot password?</Link>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><FaSpinner className="animate-spin" /><span>Signing in...</span></> : <span>Sign In</span>}
          </button>
        </form>

        <p className="text-center text-sm text-white/65">
          New to EcoReward? <Link to="/signup" className="font-bold text-white hover:text-emerald-300 transition-colors">Create account</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Login;
