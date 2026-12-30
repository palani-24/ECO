import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TAMIL_NADU_DISTRICTS } from '../context/DistrictContext';
import { FaUser, FaEnvelope, FaPhoneAlt, FaEye, FaEyeSlash, FaSpinner, FaTruck, FaMapMarkerAlt, FaLock, FaArrowRight } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { updatePageSEO } from '../utils/seo';
import AuthLayout from '../components/AuthLayout';

const REGISTRATION_ROLES = [
  { id: 'user', name: 'Citizen', icon: FaUser, badge: 'Household & Community Recycler', desc: 'Schedule pickups, earn EcoPoints, and redeem rewards.' },
  { id: 'driver', name: 'Driver', icon: FaTruck, badge: 'Green EV Fleet Partner', desc: 'Accept routes, complete pickups, and track earnings.' }
];

const VEHICLE_TYPES = ['E-Rickshaw Tipper (EV)', 'Tata Ace EV Mini Tipper', 'Hydraulic Compactor Truck (14T)', 'Battery Baler Carrier', 'Three-Wheeler Doorstep Hopper'];

const Signup = () => {
  const { signup } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('user');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [districtId, setDistrictId] = useState('coimbatore');
  const [ward, setWard] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeRole = REGISTRATION_ROLES.find(r => r.id === selectedRole) || REGISTRATION_ROLES[0];

  useEffect(() => {
    updatePageSEO({
      title: 'Register Free on EcoReward | Zero Waste Recycling Grid',
      description: 'Create your free citizen or driver account on EcoReward. Start earning cash and rewards for your household recyclables across Tamil Nadu today.',
      canonicalUrl: 'https://eco-liart-eta.vercel.app/signup',
      keywords: 'EcoReward signup, register citizen recycling, green driver registration, scrap pickup account'
    });
  }, []);

  const inputClass = 'eco-auth-input w-full rounded-[14px] py-3 px-4 text-sm font-medium outline-none transition-all';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-[#3D4F45]';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) return setError('Please enter your full name.');
    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return setError('Enter a valid 10-digit Indian mobile number.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    if (!agreeTerms) return setError('Please agree to the terms and conditions.');

    setLoading(true);
    const payload = {
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim() || `${cleanPhone}@ecoreward.tn.in`,
      password,
      role: selectedRole,
      district: districtId,
      districtName: TAMIL_NADU_DISTRICTS.find(d => d.id === districtId)?.name || 'Tamil Nadu',
      ward: ward.trim() || 'Ward 1'
    };
    if (selectedRole === 'driver') {
      if (!vehicleNumber.trim()) { setLoading(false); return setError('Vehicle plate number is required for drivers.'); }
      payload.vehicleNumber = vehicleNumber.trim().toUpperCase();
      payload.vehicleType = vehicleType;
      payload.licenseNumber = `DL-${payload.vehicleNumber}`;
    }

    try {
      const res = await signup(payload);
      setLoading(false);
      if (res.success) {
        addToast(`Welcome to EcoReward, ${name}! Your account is ready.`, 'success', 'Account Registered');
        navigate(selectedRole === 'driver' ? '/driver' : '/dashboard');
      } else {
        setError(res.message || 'Registration failed. Mobile or email may already be in use.');
      }
    } catch {
      setLoading(false);
      setError('Failed to connect to registration server. Please try again.');
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join EcoReward and start turning recyclables into real rewards."
      badge="Get Started"
      sideTitle="A cleaner Tamil Nadu starts with your next pickup."
      sideText="Register as a citizen or driver and be part of a transparent, tech-enabled recycling ecosystem."
      sidePoints={[
        { title: 'Citizens earn rewards', text: 'Doorstep pickup, verified weighing, EcoPoints and UPI payouts.' },
        { title: 'Drivers get smart routes', text: 'Optimized assignments, digital manifests, and earnings visibility.' },
        { title: 'Fast onboarding', text: 'Simple registration with role-specific details only where needed.' },
      ]}
      backgroundImage="/images/eco_signup_bg.jpg"
      maxWidth="max-w-[500px]"
    >
      <div className="space-y-5">
        <div>
          <p className={labelClass}>Register as</p>
          <div className="grid grid-cols-2 gap-2">
            {REGISTRATION_ROLES.map((role) => {
              const Icon = role.icon;
              const selected = selectedRole === role.id;
              return (
                <button key={role.id} type="button" onClick={() => { setSelectedRole(role.id); setError(''); }} aria-pressed={selected}
                  className={`flex items-center justify-center gap-2 rounded-[14px] border px-3 py-3 text-sm font-semibold transition-all ${selected ? 'border-[#0B2A1E] bg-[#0B2A1E] text-white shadow-[0_12px_24px_-14px_rgba(11,42,30,0.8)]' : 'border-[#D8E2D9] bg-white text-[#42554A] hover:border-[#B9CDBF] hover:bg-[#F7FAF5]'}`}>
                  <Icon className={`text-xs ${selected ? 'text-[#D7F27C]' : 'text-[#7C8F84]'}`} aria-hidden="true" /><span>{role.name}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[11px] font-medium text-[#5B6B62]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0D7A52]"><span className="h-1.5 w-1.5 rounded-full bg-[#0D7A52]" aria-hidden="true" />{activeRole.name}</span>
            <span className="text-[#C3D0C6]" aria-hidden="true">/</span>
            <span>{activeRole.badge}</span>
          </p>
        </div>

        {error && <motion.div role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="rounded-[14px] border border-[#F2CFCF] bg-[#FDF2F2] p-3 text-center text-xs font-medium text-[#9B2C2C]">{error}</motion.div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Full Name</label>
            <div className="relative"><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required className={`${inputClass} pr-10`} /><FaUser className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" /></div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Mobile Number</label>
              <div className="relative"><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" required maxLength={10} className={`${inputClass} pr-10`} /><FaPhoneAlt className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" /></div>
            </div>
            <div>
              <label className={labelClass}>Email (Optional)</label>
              <div className="relative"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${inputClass} pr-10`} /><FaEnvelope className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" /></div>
            </div>
          </div>

          {selectedRole === 'user' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>District</label>
                <select value={districtId} onChange={(e) => setDistrictId(e.target.value)} className={`${inputClass} cursor-pointer`}>
                  {TAMIL_NADU_DISTRICTS.map((d) => <option key={d.id} value={d.id} className="text-slate-900 bg-white">{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Ward / Area</label>
                <div className="relative"><input type="text" value={ward} onChange={(e) => setWard(e.target.value)} placeholder="Ward or area" className={`${inputClass} pr-10`} /><FaMapMarkerAlt className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" /></div>
              </div>
            </div>
          )}

          {selectedRole === 'driver' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Vehicle Type</label>
                <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} className={`${inputClass} cursor-pointer`}>
                  {VEHICLE_TYPES.map((v) => <option key={v} value={v} className="text-slate-900 bg-white">{v}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Vehicle Plate</label>
                <div className="relative"><input type="text" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="TN-38-ECO-9945" required className={`${inputClass} pr-10 uppercase tracking-wide`} /><FaTruck className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" /></div>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" required className={`${inputClass} pr-10`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#73847A] transition-colors hover:text-[#0B2A1E]" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}</button>
              </div>
            </div>
            <div>
              <label className={labelClass}>Confirm Password</label>
              <div className="relative"><input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" required className={`${inputClass} pr-10`} /><FaLock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A9A90]" aria-hidden="true" /></div>
            </div>
          </div>

          <label htmlFor="agreeTerms" className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#5B6B62]">
            <input type="checkbox" id="agreeTerms" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-[#C3D0C6] accent-[#0D7A52]" />
            <span>I agree to the terms &amp; conditions and platform usage policy.</span>
          </label>

          <button type="submit" disabled={loading} className="group flex w-full items-center justify-between gap-3 rounded-[14px] bg-[#0B2A1E] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_-22px_rgba(11,42,30,0.9)] transition-all hover:bg-[#143B2C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? <span className="flex items-center gap-2.5"><FaSpinner className="animate-spin text-[#D7F27C]" aria-hidden="true" /><span>Creating account...</span></span> : <span>Create {activeRole.name} Account</span>}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#D7F27C] text-[11px] text-[#0B2A1E] transition-transform group-hover:translate-x-0.5">
              {loading ? <FaSpinner className="animate-spin" aria-hidden="true" /> : <FaArrowRight aria-hidden="true" />}
            </span>
          </button>
        </form>

        <p className="text-center text-sm text-[#5B6B62]">
          Already have an account? <Link to="/login" className="font-semibold text-[#0D7A52] underline-offset-4 transition-colors hover:text-[#0B2A1E] hover:underline">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Signup;
