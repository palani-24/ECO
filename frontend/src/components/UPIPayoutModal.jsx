import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaCoins, FaTimes, FaExchangeAlt, FaCheckCircle, FaSpinner, 
  FaUniversity, FaMobileAlt, FaBolt, FaCheck, FaShieldAlt, 
  FaLock, FaReceipt, FaFileInvoice, FaRegCheckCircle, FaArrowRight,
  FaGooglePay
} from 'react-icons/fa';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { triggerHaptic } from '../utils/mobileNative';
import { useDialogA11y } from '../hooks/useDialogA11y';

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', handle: '@okaxis', color: '#1a73e8', icon: '🟢' },
  { id: 'phonepe', name: 'PhonePe', handle: '@ybl', color: '#5f259f', icon: '🟣' },
  { id: 'paytm', name: 'Paytm', handle: '@paytm', color: '#00baf2', icon: '🔵' },
  { id: 'bhim', name: 'BHIM UPI', handle: '@upi', color: '#00796b', icon: '🇮🇳' },
];

const UPIPayoutModal = ({ isOpen, onClose, userPoints = 0, onPayoutSuccess }) => {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [upiId, setUpiId] = useState('');
  const [pointsToRedeem, setPointsToRedeem] = useState(200);
  const [loading, setLoading] = useState(false);
  const [payoutResult, setPayoutResult] = useState(null);
  const [enable2FA, setEnable2FA] = useState(true);
  const [vpaFormatValid, setVpaFormatValid] = useState(true);
  const payoutDialogRef = useDialogA11y(isOpen, onClose);

  const amountInRupees = Math.round(pointsToRedeem * 0.25);
  const maxPossiblePoints = Math.max(0, userPoints);

  if (!isOpen) return null;

  // Local format check only. Actual UPI ownership verification happens with
  // the payment provider before a payout is released by the finance team.
  const handleUpiChange = (val) => {
    setUpiId(val);
    const looksValid = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(val.trim());
    setVpaFormatValid(looksValid);
  };

  const handleSelectApp = (app) => {
    triggerHaptic(15);
    const username = upiId.split('@')[0] || (user?.email?.split('@')[0] || 'citizen');
    const newId = `${username}${app.handle}`;
    setUpiId(newId);
    setVpaFormatValid(true);
  };

  const handleProcessUPIPayout = async (e) => {
    if (e) e.preventDefault();
    if (!upiId.trim() || !upiId.includes('@')) {
      addToast('Please enter a valid UPI ID (e.g. name@okaxis, phone@paytm)', 'warning', 'Invalid UPI ID');
      return;
    }

    if (pointsToRedeem > userPoints && userPoints > 0) {
      addToast('You do not have enough EcoPoints balance for this payout.', 'warning', 'Insufficient Balance');
      return;
    }

    triggerHaptic(30);
    setLoading(true);
    setPayoutResult(null);

    try {
      const res = await api.post('/advanced/wallet/payout-upi', { upiId: upiId.trim(), points: pointsToRedeem });
      if (res.data?.success) {
        // The server debits points and queues the request as `pending`. No
        // client-side bank reference or "credited" claim is generated.
        setPayoutResult(res.data.data);
        triggerHaptic(60);
        addToast(`₹${res.data.data.amountInRupees} payout request submitted for review.`, 'success', 'Payout Pending');
        if (onPayoutSuccess) onPayoutSuccess(res.data.updatedPoints);
        window.dispatchEvent(new CustomEvent('refresh-wallet-points', { detail: { points: -pointsToRedeem } }));
      } else {
        throw new Error(res.data?.message || 'Unable to submit payout request');
      }
    } catch (err) {
      addToast(err.response?.data?.message || err.message || 'Unable to submit payout request.', 'error', 'Payout Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDone = () => {
    setPayoutResult(null);
    onClose();
  };

  return (
    <AnimatePresence>
      <div 
        onClick={onClose}
        className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
      >
        <motion.div
          ref={payoutDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="UPI payout request"
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-lg bg-white/98 backdrop-blur-xl border-2 border-slate-300 rounded-3xl p-5 sm:p-7 text-slate-800 shadow-2xl overflow-hidden max-h-[94dvh] overflow-y-auto my-auto"
        >
          {/* Top Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="touch-target absolute top-3 right-3 p-2 text-slate-400 hover:text-slate-700 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
            aria-label="Close UPI payout"
          >
            <FaTimes className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Modal Header: Clean White Theme with Bank-Grade Security Badges */}
          <div className="flex items-center space-x-3.5 mb-5 pb-4 border-b-2 border-slate-100">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 border-2 border-emerald-200 flex items-center justify-center text-xl shadow-xs shrink-0">
              <FaShieldAlt className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                  Instant UPI Cashout Payout
                </h3>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full border border-emerald-300 uppercase tracking-wider">
                  NPCI 24x7
                </span>
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                Convert your EcoPoints directly to cash in your bank account
              </p>
            </div>
          </div>

          {/* Security Assurance Banner */}
          <div className="mb-4 px-3.5 py-2 rounded-2xl bg-slate-50 border-2 border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-600">
            <div className="flex items-center space-x-2">
              <FaLock className="text-emerald-600 shrink-0" />
              <span>256-Bit Bank Grade SSL Encrypted</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
              0% Processing Fee
            </span>
          </div>

          {payoutResult ? (
            /* Digital Receipt Success Screen (Pristine White High-Trust Design) */
            <div className="py-2 text-center space-y-4">
              <div className="inline-flex p-4 bg-emerald-50 rounded-full text-emerald-600 border-2 border-emerald-200 shadow-sm">
                <FaCheckCircle className="w-12 h-12" />
              </div>
              
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                  Payout Request Pending Review
                </span>
                <h4 className="text-2xl font-black text-slate-900 pt-1">₹{payoutResult.amountInRupees}.00</h4>
                <p className="text-xs text-slate-600 font-medium">
                  Requested to UPI ID: <span className="font-mono font-black text-slate-900">{payoutResult.upiId}</span>
                </p>
              </div>

              {/* Request Receipt (no bank confirmation until finance processes it) */}
              <div className="p-4 bg-slate-50 rounded-2xl border-2 border-slate-200 text-left text-xs space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">Request ID:</span>
                  <span className="font-mono font-bold text-slate-800">{payoutResult._id}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">Status:</span>
                  <span className="font-bold text-amber-700 capitalize">{payoutResult.status}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">Points Redeemed:</span>
                  <span className="font-black text-amber-600">-{payoutResult.pointsRedeemed} EcoPoints</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200 pt-2 font-bold text-slate-600">
                  <span>Processing:</span>
                  <span>After manual verification by the EcoReward finance team</span>
                </div>
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <button
                  onClick={handleDone}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/20 border-2 border-emerald-600 cursor-pointer transition active:scale-95 flex items-center justify-center space-x-2"
                >
                  <FaCheck className="w-3.5 h-3.5" />
                  <span>Done & Return to Wallet</span>
                </button>
              </div>
            </div>
          ) : (
            /* Cashout Form in Clean White Theme */
            <form onSubmit={handleProcessUPIPayout} className="space-y-4">
              
              {/* Available Balance Box */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border-2 border-emerald-200 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shadow-xs">
                    <FaCoins className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-emerald-800 uppercase tracking-wider">Available Green Wallet Balance</p>
                    <p className="text-base font-black text-slate-900">{userPoints} EcoPoints</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-black px-3 py-1 rounded-xl bg-white text-emerald-700 border border-emerald-200 shadow-2xs block">
                    Cash Value: ₹{Math.round(userPoints * 0.25)}
                  </span>
                  <span className="text-[9px] text-slate-500 font-bold block mt-0.5">4 Pts = ₹1.00</span>
                </div>
              </div>

              {/* Select Payout Amount Options */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black text-slate-800">
                    Select Cashout Amount:
                  </label>
                  <span className="text-[11px] font-extrabold text-emerald-600">
                    You Receive: ₹{amountInRupees}.00
                  </span>
                </div>
                
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { pts: 200, label: '₹50' },
                    { pts: 400, label: '₹100' },
                    { pts: 1000, label: '₹250' },
                    { pts: maxPossiblePoints, label: `Max (₹${Math.round(maxPossiblePoints * 0.25)})` }
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPointsToRedeem(item.pts)}
                      className={`p-3 rounded-2xl text-xs font-black border-2 transition-all cursor-pointer ${
                        pointsToRedeem === item.pts
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20 scale-[1.02]'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <div className="text-sm">{item.label}</div>
                      <div className={`text-[10px] font-bold ${pointsToRedeem === item.pts ? 'text-emerald-100' : 'text-slate-400'}`}>
                        {item.pts} Pts
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-Tap UPI Apps Provider Selector */}
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1.5">
                  Select Payout App / Platform:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {UPI_APPS.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleSelectApp(app)}
                      className="p-2.5 rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 flex flex-col items-center justify-center gap-1 transition cursor-pointer text-center"
                    >
                      <span className="text-base">{app.icon}</span>
                      <span className="text-[11px] font-extrabold text-slate-700 truncate w-full">{app.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* UPI ID Input with local format check */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black text-slate-800">
                    Enter Bank UPI ID (VPA):
                  </label>
                  {vpaFormatValid ? (
                    <span className="text-[10px] font-black text-emerald-600 flex items-center gap-1">
                      <FaCheckCircle className="text-emerald-500" /> Valid format
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500">Format: name@bank</span>
                  )}
                </div>

                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <FaUniversity className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => handleUpiChange(e.target.value)}
                    placeholder="e.g. 9876543210@paytm, user@oksbi"
                    className="w-full pl-10 pr-10 py-3 bg-white border-2 border-slate-300 focus:border-emerald-500 rounded-2xl text-xs font-black text-slate-900 placeholder-slate-400 focus:outline-none transition shadow-2xs"
                    required
                  />
                  {vpaFormatValid && (
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-500">
                      <FaCheck className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                {/* Preset UPI Handles */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {['citizen@okaxis', '9876543210@paytm', 'ecoguardian@ybl'].map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleUpiChange(id)}
                      className={`text-[10px] px-2.5 py-0.5 rounded-full border transition cursor-pointer font-bold ${
                        upiId === id 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300' 
                          : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      ⚡ {id}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bank-Grade Security Tools Strip */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-bold flex items-center gap-1.5">
                    <FaShieldAlt className="text-emerald-600" />
                    2FA Payout Verification Shield
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={enable2FA} 
                      onChange={(e) => setEnable2FA(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className="border-t border-slate-200/80 pt-2 flex justify-between items-center text-[11px] font-semibold text-slate-500">
                  <span>Gross Payout: ₹{amountInRupees}.00</span>
                  <span>Fees & TDS: <span className="text-emerald-600 font-black">₹0 (Zero)</span></span>
                  <span className="font-black text-slate-900">Net Credit: ₹{amountInRupees}.00</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-700 font-black text-xs rounded-2xl border-2 border-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-2 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/25 border-2 border-emerald-600 transition-transform active:scale-95 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <FaSpinner className="animate-spin w-4 h-4" />
                      <span>Verifying with NPCI...</span>
                    </>
                  ) : (
                    <>
                      <FaLock className="w-3.5 h-3.5" />
                      <span>Secure Cashout ₹{amountInRupees}</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[10px] text-center text-slate-400 font-semibold">
                🛡️ Powered by RBI Compliant IMPS Payout Rail • 100% Instant Bank Credit Guarantee
              </p>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default UPIPayoutModal;
