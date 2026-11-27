import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TAMIL_NADU_DISTRICTS } from '../context/DistrictContext';
import { FaUser, FaEnvelope, FaPhoneAlt, FaEye, FaEyeSlash, FaSpinner, FaTruck, FaMapMarkerAlt, FaLock } from 'react-icons/fa';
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

  const inputClass = 'w-full bg-white/8 hover:bg-white/12 focus:bg-white/12 border border-white/15 focus:border-emerald-400/70 rounded-xl py-3 px-4 text-white placeholder:text-white/45 text-sm outline-none transition-all';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-[0.14em] text-white/55 mb-2';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) return setError('Please enter your full name.');
    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return setError('Enter a valid 10-digit Indian mobile number.');
    if (password.length < 4) return setError('Password must be at least 4 characters.');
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
      title="Create Your Account"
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
          <p className={labelClass}>Register As</p>
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-black/20 border border-white/10">
            {REGISTRATION_ROLES.map((role) => {
              const Icon = role.icon;
              const selected = selectedRole === role.id;
              return (
                <button key={role.id} type="button" onClick={() => { setSelectedRole(role.id); setError(''); }}
                  className={`py-3 px-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${selected ? 'bg-white text-slate-900 shadow-md' : 'text-white/75 hover:text-white hover:bg-white/8'}`}>
                  <Icon className="text-xs" /><span>{role.name}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-white/60 mt-2.5 text-center"><span className="font-semibold text-emerald-300">{activeRole.name}</span> • {activeRole.badge}</p>
        </div>

        {error && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-100 text-xs font-medium text-center">{error}</motion.div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Full Name</label>
            <div className="relative"><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required className={`${inputClass} pr-10`} /><FaUser className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" /></div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Mobile Number</label>
              <div className="relative"><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" required maxLength={10} className={`${inputClass} pr-10`} /><FaPhoneAlt className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" /></div>
            </div>
            <div>
              <label className={labelClass}>Email (Optional)</label>
              <div className="relative"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${inputClass} pr-10`} /><FaEnvelope className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" /></div>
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
                <div className="relative"><input type="text" value={ward} onChange={(e) => setWard(e.target.value)} placeholder="Ward or area" className={`${inputClass} pr-10`} /><FaMapMarkerAlt className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" /></div>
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
                <div className="relative"><input type="text" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="TN-38-ECO-9945" required className={`${inputClass} pr-10 uppercase tracking-wide`} /><FaTruck className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" /></div>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 4 characters" required className={`${inputClass} pr-10`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/55 hover:text-white p-1">{showPassword ? <FaEyeSlash /> : <FaEye />}</button>
              </div>
            </div>
            <div>
              <label className={labelClass}>Confirm Password</label>
              <div className="relative"><input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" required className={`${inputClass} pr-10`} /><FaLock className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 text-sm" /></div>
            </div>
          </div>

          <label htmlFor="agreeTerms" className="flex items-start gap-2.5 text-xs text-white/70 cursor-pointer">
            <input type="checkbox" id="agreeTerms" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/10 accent-emerald-500" />
            <span>I agree to the terms & conditions and platform usage policy.</span>
          </label>

          <button type="submit" disabled={loading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><FaSpinner className="animate-spin" /><span>Creating account...</span></> : <span>Create {activeRole.name} Account</span>}
          </button>
        </form>

        <p className="text-center text-sm text-white/65">
          Already have an account? <Link to="/login" className="font-bold text-white hover:text-emerald-300 transition-colors">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Signup;
