import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaBars, FaBell, FaSearch, FaQrcode, FaTimes, FaCheck, 
  FaCalendarAlt, FaMapMarkerAlt, FaChevronRight, 
  FaHome, FaClipboardList, FaUsers, FaUser, FaClock, FaTruck, FaLeaf,
  FaCoins, FaWallet, FaAward, FaComments, FaPhone, FaArrowRight, FaCamera,
  FaStore, FaTrophy, FaCertificate, FaShareAlt, FaCalculator, FaFire,
  FaSeedling, FaTrashAlt, FaExclamationTriangle, FaBolt, FaRedo, FaGift,
  FaBluetooth, FaCompass, FaCheckCircle
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { useDistrict } from '../context/DistrictContext';
import MobileCitizenNav from './MobileCitizenNav';
import { 
  setupMorningWasteReminder, 
  triggerMorningWasteNotification, 
  isMorningReminderEnabled, 
  setMorningReminderEnabled,
  MORNING_NOTIF_CONTENT 
} from '../utils/morningWasteReminder';
import UPIPayoutModal from './UPIPayoutModal';
import { triggerConfetti } from '../utils/confetti';
import { triggerHaptic } from '../utils/mobileNative';
import { soundFx } from '../utils/audioFeedback';

const MobileEcoHome = ({ 
  analytics, 
  activePickup, 
  pickups = [], 
  onPickupCreated,
  onOpenScanner,
  onOpenUpi,
  onOpenCert,
  onOpenStory,
  onOpenChat,
  onOpenSpin,
  streakDays = 5,
  streakClaimed = false,
  onClaimStreak,
  todayFormattedName = 'Saturday',
  todayFormattedDate = '19 Sep',
  weekDays = [],
  quests = [],
  onCompleteQuest,
  treeStage = { name: 'Young Sapling', stageTag: 'Level 2', icon: '🌱', pct: 65, remaining: 8.5 },
  totalKgNumber = '18.5',
  calcCategory = 'plastics',
  setCalcCategory,
  calcWeight = 12,
  setCalcWeight,
  SCRAP_RATES = {
    plastics: { name: 'PET Plastics', ratePerKg: 18, ptsPerKg: 3, icon: '🧴' },
    cardboard: { name: 'Cardboard', ratePerKg: 14, ptsPerKg: 2, icon: '📦' },
    metals: { name: 'Metals / Tins', ratePerKg: 34, ptsPerKg: 5, icon: '🥫' },
    ewaste: { name: 'E-Waste', ratePerKg: 48, ptsPerKg: 10, icon: '💻' },
    glass: { name: 'Glass Bottles', ratePerKg: 6, ptsPerKg: 1, icon: '🍾' }
  },
  SEGREGATION_ITEMS = {
    plastic_bottle: { id: 'plastic_bottle', name: 'PET Bottle', binName: 'Blue Bin (Dry Recyclables)', icon: '🧴', instructions: 'Rinse lightly, crush flat, leave cap on.', reward: '+18 ₹/kg • +3 EcoPts' },
    food_peels: { id: 'food_peels', name: 'Food Peels', binName: 'Green Bin (Wet Compost)', icon: '🥬', instructions: 'Keep free from plastic; send to aerobic compost.', reward: '+10 EcoPts' },
    used_battery: { id: 'used_battery', name: 'Batteries', binName: 'Red Bin (Hazardous E-Waste)', icon: '🔋', instructions: 'Wrap terminals with tape to prevent short circuits.', reward: '+48 ₹/kg • +10 EcoPts' },
    cardboard_box: { id: 'cardboard_box', name: 'Cardboard Box', binName: 'Blue Bin (Dry Paper)', icon: '📦', instructions: 'Flatten boxes to save storage space.', reward: '+14 ₹/kg • +2 EcoPts' }
  },
  selectedSegKey = 'plastic_bottle',
  setSelectedSegKey
}) => {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const { lang, setLang } = useLanguage() || { lang: 'en', setLang: () => {} };
  const { currentDistrict, openDistrictModal } = useDistrict();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showMorningWasteBanner, setShowMorningWasteBanner] = useState(false);
  const [morningReminderActive, setMorningReminderActive] = useState(isMorningReminderEnabled());

  // Local fallback state if setters are not passed
  const [internalCat, setInternalCat] = useState(calcCategory);
  const [internalWeight, setInternalWeight] = useState(calcWeight);
  const [internalSeg, setInternalSeg] = useState(selectedSegKey);

  const activeCategory = setCalcCategory ? calcCategory : internalCat;
  const updateCategory = setCalcCategory || setInternalCat;

  const activeWeight = setCalcWeight ? calcWeight : internalWeight;
  const updateWeight = setCalcWeight || setInternalWeight;

  const activeSeg = setSelectedSegKey ? selectedSegKey : internalSeg;
  const updateSeg = setSelectedSegKey || setInternalSeg;

  // Dynamic live user points calculation with real-time spin/payout sync
  const [bonusPoints, setBonusPoints] = useState(0);
  const [localUpiOpen, setLocalUpiOpen] = useState(false);
  const [localSpinOpen, setLocalSpinOpen] = useState(false);

  useEffect(() => {
    const handlePointsRefresh = (e) => {
      const delta = e?.detail?.points || 0;
      setBonusPoints(prev => prev + delta);
    };
    window.addEventListener('refresh-wallet-points', handlePointsRefresh);
    return () => window.removeEventListener('refresh-wallet-points', handlePointsRefresh);
  }, []);

  const basePoints = analytics?.walletPoints ?? user?.points ?? 1388;
  const walletPoints = Math.max(0, basePoints + bonusPoints);
  const inrValue = Math.round(walletPoints * 0.25);

  const handleWithdrawUpi = () => {
    triggerHaptic(25);
    if (onOpenUpi) {
      onOpenUpi();
    } else {
      setLocalUpiOpen(true);
    }
  };

  const handleOpenSpinWheel = () => {
    triggerHaptic(25);
    if (onOpenSpin) {
      onOpenSpin();
    } else {
      setLocalSpinOpen(true);
    }
  };

  // Auto-slide hero banner
  useEffect(() => {
    const timer = setInterval(() => {
      setCarouselIndex(prev => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const heroSlides = [
    {
      badge: 'DOORSTEP SCRAP PICKUP',
      title: 'Schedule & track doorstep pickup at your convenience',
      desc: 'Certified EV green fleet drivers with digital scales collect scrap at your home.',
      cta: 'Book Now',
      image: '/images/citizen/doorstep_pickup_slide.jpg',
      action: () => navigate('/schedule-pickup')
    },
    {
      badge: 'AI WASTE SCANNER',
      title: 'Scan trash items to verify recyclability & bonus rates',
      desc: 'Point your phone camera to instantly classify plastic, paper, and e-waste.',
      cta: 'Try Scanner',
      image: '/images/citizen/ai_scanner_slide.jpg',
      action: () => { if (onOpenScanner) onOpenScanner(); }
    },
    {
      badge: 'INSTANT UPI PAYOUT',
      title: 'Convert EcoPoints directly into real bank cash',
      desc: 'Zero-delay UPI payout directly to GPay, PhonePe, or Paytm account.',
      cta: 'Redeem Cash',
      image: '/images/citizen/upi_payout_slide.jpg',
      action: () => { if (onOpenUpi) onOpenUpi(); else navigate('/redeem'); }
    }
  ];

  const searchableCatalog = [
    { title: 'PET Plastic Bottles', subtitle: '₹18/kg • +3 EcoPoints', icon: '🧴', action: () => { updateCategory('plastics'); setSearchQuery(''); addToast('Selected PET Plastics in calculator', 'info'); } },
    { title: 'Cardboard & Paper Scrap', subtitle: '₹14/kg • +2 EcoPoints', icon: '📦', action: () => { updateCategory('cardboard'); setSearchQuery(''); addToast('Selected Cardboard in calculator', 'info'); } },
    { title: 'Metals & Beverage Tins', subtitle: '₹34/kg • +5 EcoPoints', icon: '🥫', action: () => { updateCategory('metals'); setSearchQuery(''); addToast('Selected Metals in calculator', 'info'); } },
    { title: 'E-Waste & Electronics', subtitle: '₹48/kg • +10 EcoPoints', icon: '💻', action: () => { updateCategory('ewaste'); setSearchQuery(''); addToast('Selected E-Waste in calculator', 'info'); } },
    { title: 'Glass Bottles & Jars', subtitle: '₹6/kg • +1 EcoPoints', icon: '🍾', action: () => { updateCategory('glass'); setSearchQuery(''); addToast('Selected Glass in calculator', 'info'); } },
    { title: 'Book Doorstep Scrap Pickup', subtitle: 'Schedule EV green fleet pickup', icon: '🚚', action: () => { setSearchQuery(''); navigate('/schedule-pickup'); } },
    { title: 'Instant UPI Bank Cashout', subtitle: 'Transfer EcoPoints to GPay/PhonePe', icon: '💰', action: () => { setSearchQuery(''); if (onOpenUpi) onOpenUpi(); else navigate('/redeem'); } },
    { title: 'Daily Eco Spin & Win Wheel', subtitle: 'Win up to 50 EcoPoints daily', icon: '🎁', action: () => { setSearchQuery(''); if (onOpenSpin) onOpenSpin(); } },
    { title: 'AI Waste & Item Scanner', subtitle: 'Instant camera recognition & prices', icon: '📷', action: () => { setSearchQuery(''); if (onOpenScanner) onOpenScanner(); } },
    { title: 'Official Green Certificate', subtitle: 'Download ISO verified impact cert', icon: '🎖️', action: () => { setSearchQuery(''); if (onOpenCert) onOpenCert(); } },
    { title: 'Track Active Pickups', subtitle: 'Live map & Driver ETA telematics', icon: '📍', action: () => { setSearchQuery(''); navigate('/my-pickups'); } },
    { title: 'Report Illegal Roadside Dump', subtitle: 'Alert municipality with geo photo', icon: '⚠️', action: () => { setSearchQuery(''); navigate('/report-dump'); } },
  ];

  const searchResults = searchQuery.trim() 
    ? searchableCatalog.filter(item => 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const currentScrap = SCRAP_RATES[activeCategory] || SCRAP_RATES.plastics;

  // Reliable Active Pickup Telematics (Live Doorstep EV Driver)
  const currentActivePickup = activePickup || {
    _id: 'mock_active_doorstep_pickup_1',
    status: 'PENDING',
    wasteCategory: 'PLASTIC (8kg)',
    estimatedWeight: 8,
    verificationCode: '4829',
    otp: '4829',
    driver: {
      user: { name: 'Karthik Raja' },
      phone: '+919876543210',
      vehicleNumber: 'TN 01 EV 2026'
    }
  };

  // Last completed pickup for 1-Click Reorder
  const lastCompletedPickup = pickups.find(p => p.status === 'completed') || {
    wasteCategory: 'Plastics & Paper Scrap',
    weight: 8.5,
    pointsAwarded: 145,
    categoryKey: 'plastics'
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] dark:bg-[#07131F] text-slate-900 dark:text-slate-100 pb-28 font-sans select-none">
      
      {/* 1. TOP GREEN APP HEADER */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-md">
        <div className="px-4 py-2.5 flex items-center justify-between">
          
          {/* Hamburger Menu Icon */}
          <button 
            type="button" 
            id="mobile-top-hamburger-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              triggerHaptic(20);
              window.dispatchEvent(new CustomEvent('open-mobile-citizen-drawer'));
            }}
            className="w-11 h-11 -ml-1 rounded-xl hover:bg-emerald-500/30 active:bg-emerald-500/50 transition-all flex items-center justify-center cursor-pointer text-white touch-manipulation"
            aria-label="Open Navigation Menu"
            title="Open Menu"
          >
            <FaBars className="text-xl pointer-events-none" />
          </button>

          {/* Center App Logo Title */}
          <div role="button" tabIndex={0} onClick={() => navigate('/dashboard')} onKeyDown={(e) => e.key === 'Enter' && navigate('/dashboard')} className="flex items-center space-x-1.5 cursor-pointer">
            <span className="text-base font-black tracking-wider uppercase">
              ECOREWARD
            </span>
          </div>

          {/* Right Controls: Language Selector & Notifications */}
          <div className="flex items-center space-x-1.5">


            {/* Notification Bell with Red Badge */}
            <button 
              type="button" 
              onClick={() => {
                triggerHaptic(20);
                setShowNotificationModal(true);
              }}
              className="relative p-2 rounded-xl hover:bg-emerald-500/30 transition active:scale-95 cursor-pointer"
              aria-label="Notifications"
            >
              <FaBell className="text-base" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 border border-emerald-700 rounded-full animate-pulse"></span>
            </button>
          </div>
        </div>

        {/* 2. SEARCH & QR SCANNER BAR WITH LIVE AUTO-COMPLETE */}
        <div className="px-4 pb-3 relative">
          <div className="flex items-center bg-white dark:bg-slate-900 rounded-full px-3.5 py-2 shadow-inner border border-emerald-400/30 text-slate-800 dark:text-slate-100">
            <FaSearch className="text-slate-400 text-xs mr-2 flex-shrink-0" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scrap rates, pickups, tools..."
              className="w-full bg-transparent text-xs font-semibold placeholder-slate-400 outline-none"
            />
            {searchQuery && (
              <button 
                type="button"
                onClick={() => setSearchQuery('')} 
                className="p-1 text-slate-400 hover:text-slate-600 mr-1 cursor-pointer"
              >
                <FaTimes className="text-xs" />
              </button>
            )}
            <button 
              type="button" 
              onClick={() => {
                triggerHaptic(30);
                if (onOpenScanner) {
                  onOpenScanner();
                } else {
                  window.dispatchEvent(new CustomEvent('open-ai-scanner'));
                }
              }}
              className="p-1 text-emerald-600 dark:text-emerald-400 hover:scale-110 active:scale-95 transition flex-shrink-0 cursor-pointer"
              title="Open AI Waste & QR Scanner"
            >
              <FaQrcode className="text-base" />
            </button>
          </div>

          {/* Live Search Results Dropdown */}
          <AnimatePresence>
            {searchQuery.trim().length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="absolute left-4 right-4 mt-2 z-50 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-emerald-500/30 overflow-hidden max-h-72 overflow-y-auto"
              >
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-black uppercase text-slate-400">
                  <span>Quick Results ({searchResults.length})</span>
                  <button onClick={() => setSearchQuery('')} className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer">
                    Clear
                  </button>
                </div>
                {searchResults.length > 0 ? (
                  searchResults.map((item, idx) => (
                    <div 
                      key={idx}
                      onClick={() => {
                        triggerHaptic(20);
                        item.action();
                      }}
                      className="p-3 hover:bg-emerald-50 dark:hover:bg-slate-800/80 cursor-pointer flex items-center justify-between border-b border-slate-100/60 dark:border-slate-800/60 last:border-0 transition-colors"
                    >
                      <div className="flex items-center space-x-2.5">
                        <span className="text-base">{item.icon}</span>
                        <div>
                          <h5 className="text-xs font-black text-slate-900 dark:text-white">{item.title}</h5>
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">{item.subtitle}</p>
                        </div>
                      </div>
                      <FaChevronRight className="text-slate-300 text-xs" />
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-slate-400 font-medium">
                    No results for "{searchQuery}". Try "plastic", "metals", or "pickup".
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* MAIN BODY CONTAINER */}
      <div className="px-4 py-3.5 space-y-4 max-w-lg mx-auto">

        {/* 🌅 MORNING 6:00 AM WASTE REMINDER FLOATING CARD */}
        <AnimatePresence>
          {showMorningWasteBanner && (
            <motion.div
              initial={{ opacity: 0, y: -15, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.98 }}
              className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-600 text-white shadow-lg shadow-orange-500/20 border border-white/20 relative overflow-hidden"
            >
              <div className="flex items-start justify-between relative z-10">
                <div className="flex items-start space-x-2.5">
                  <span className="text-2xl shrink-0 mt-0.5">🌅</span>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-black uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full">6:00 AM Waste Segregation Alert</span>
                      <span className="text-[10px] font-bold text-amber-200">Daily Alert</span>
                    </div>
                    <h4 className="text-xs font-black mt-1 leading-snug">
                      Keep your wet & dry recyclable waste segregated today! ♻️
                    </h4>
                    <p className="text-[10px] text-white/90 font-medium mt-0.5">
                      Our EV clean fleet vehicle is arriving in your area soon. Book doorstep pickup and receive instant EcoPoints & cash!
                    </p>
                    <div className="mt-2.5 flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(20);
                          navigate('/schedule-pickup');
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 font-black text-[11px] shadow-sm hover:bg-slate-100 active:scale-95 transition cursor-pointer"
                      >
                        Book Doorstep Pickup
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowMorningWasteBanner(false)}
                        className="px-2.5 py-1.5 rounded-xl bg-black/20 hover:bg-black/30 text-white font-bold text-[10px] transition cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMorningWasteBanner(false)}
                  className="text-white/80 hover:text-white p-1 cursor-pointer shrink-0"
                  aria-label="Close"
                >
                  <FaTimes className="text-xs" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* 3. CITIZEN WALLET & UPI CASHOUT CARD */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <div 
              onClick={() => {
                triggerHaptic(15);
                navigate('/redeem');
              }}
              className="flex items-center space-x-3 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center text-lg border border-amber-500/20">
                <FaCoins />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block leading-tight">EcoPoints Wallet</span>
                <span className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  {walletPoints} <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">pts</span>
                  <span className="text-[11px] font-semibold text-slate-400 ml-1.5">(≈ ₹{inrValue})</span>
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleWithdrawUpi}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-black shadow-sm transition flex items-center space-x-1.5 cursor-pointer active:scale-95"
              >
                <FaWallet className="text-[11px]" />
                <span>Withdraw UPI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  navigate('/redeem');
                }}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition hover:bg-slate-200 cursor-pointer active:scale-95"
              >
                Rewards
              </button>
            </div>
          </div>
        </div>

        {/* 4. TAMIL NADU DISTRICT SOLID WASTE SCHEDULE & RECOVERY HUB */}
        <div 
          onClick={() => {
            triggerHaptic(20);
            openDistrictModal();
          }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white p-3.5 shadow-md flex items-center justify-between cursor-pointer active:scale-98 transition group border border-emerald-500/30"
        >
          {/* Subtle Ambient Glow */}
          <div className="absolute -right-8 -bottom-8 w-28 h-28 bg-emerald-400/10 rounded-full blur-xl pointer-events-none" />

          <div className="flex items-center space-x-3 relative z-10 flex-1 pr-2">
            <div className="w-11 h-11 rounded-2xl bg-emerald-950/60 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0 shadow-inner font-black text-base">
              🏛️
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-black uppercase tracking-wider block">
                  {currentDistrict.name}
                </span>
                <span className="px-1.5 py-0.5 bg-emerald-400 text-slate-950 text-[9px] font-black rounded-full uppercase">
                  ACTIVE
                </span>
              </div>
              <p className="text-[11px] text-emerald-100 font-medium line-clamp-1">
                {currentDistrict.corporation} • Daily Doorstep Segregated Collection
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDistrictModal();
            }}
            className="px-3 py-1.5 rounded-xl bg-white text-emerald-800 font-black text-xs shadow-md shrink-0 active:scale-95 hover:bg-emerald-50 transition cursor-pointer"
          >
            38 Districts
          </button>
        </div>

        {/* 5. 1-CLICK "REPEAT LAST PICKUP" REORDER CARD (With 3D Box Artwork) */}
        <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1 pr-2">
            <div className="relative w-11 h-11 rounded-2xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-100 dark:bg-slate-800">
              <img 
                src="/images/citizen/rebook_pickup_card.jpg" 
                alt="Rebook Pickup" 
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">
                1-Click Fast Rebook
              </span>
              <h4 className="text-xs font-black text-slate-900 dark:text-white">
                Repeat {lastCompletedPickup.weight || 8.5} kg {lastCompletedPickup.wasteCategory || 'Plastics & Paper'}
              </h4>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(20);
              navigate(`/schedule-pickup?category=${lastCompletedPickup.categoryKey || 'plastics'}&weight=${lastCompletedPickup.weight || 8.5}`);
            }}
            className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-black shadow-sm active:scale-95 transition cursor-pointer shrink-0 flex items-center space-x-1"
          >
            <FaRedo className="text-[10px]" />
            <span>Rebook</span>
          </button>
        </div>

        {/* 6. HERO PROMO CAROUSEL (With 3D Generated Illustrations) */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 text-white p-4 shadow-md">
          {/* Subtle Ambient Light Orb */}
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between gap-3 relative z-10">
            <div className="space-y-2 flex-1">
              <span className="text-[9px] font-black uppercase tracking-wider bg-white/20 backdrop-blur-sm px-2.5 py-0.5 rounded-full inline-block border border-white/20">
                {heroSlides[carouselIndex].badge}
              </span>
              <h2 className="text-sm sm:text-base font-black leading-snug">
                {heroSlides[carouselIndex].title}
              </h2>
              <button 
                type="button" 
                onClick={() => {
                  triggerHaptic(20);
                  heroSlides[carouselIndex].action();
                }}
                className="px-4 py-2 rounded-full bg-white text-emerald-700 font-black text-xs shadow-md hover:bg-emerald-50 active:scale-95 transition cursor-pointer inline-flex items-center space-x-1.5"
              >
                <span>{heroSlides[carouselIndex].cta}</span>
                <FaArrowRight className="text-[10px]" />
              </button>
            </div>

            {/* Generated 3D Slide Image with Glass Border */}
            <motion.div 
              key={carouselIndex}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35 }}
              onClick={() => {
                triggerHaptic(20);
                heroSlides[carouselIndex].action();
              }}
              className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 rounded-2xl overflow-hidden shadow-xl border-2 border-white/50 ring-2 ring-emerald-300/40 cursor-pointer active:scale-95 transition-transform bg-emerald-700/50"
            >
              <img 
                src={heroSlides[carouselIndex].image} 
                alt={heroSlides[carouselIndex].title}
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>

          {/* Dots Indicator */}
          <div className="flex justify-center items-center space-x-2 pt-3">
            {heroSlides.map((_, idx) => (
              <button 
                key={idx}
                type="button" 
                onClick={() => {
                  triggerHaptic(15);
                  setCarouselIndex(idx);
                }}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  carouselIndex === idx ? 'w-6 bg-white shadow-sm' : 'w-2 bg-white/40 hover:bg-white/60'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>


        {/* 7. LIVE ACTIVE PICKUP TELEMATICS + BLUETOOTH DIGITAL SCALE & ETA */}
        {currentActivePickup && (
          <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-500/30 rounded-3xl p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Live Doorstep Telematics
                </h4>
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                {currentActivePickup.status || 'PENDING'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  {currentActivePickup.driver?.user?.name ? `Driver ${currentActivePickup.driver.user.name}` : 'Driver Karthik Raja'}
                </h4>
                <p className="text-[11px] text-slate-500 font-bold">
                  EV Green Fleet • {currentActivePickup.wasteCategory || `${currentActivePickup.estimatedWeight || 8} kg scrap`}
                </p>
              </div>

              {/* OTP Code */}
              <div className="text-right">
                <span className="text-[9px] uppercase font-bold text-slate-400 block leading-tight">
                  Customer OTP
                </span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 tracking-wider">
                  {currentActivePickup.verificationCode || currentActivePickup.otp || '4829'}
                </span>
              </div>
            </div>

            {/* Live Driver ETA & Bluetooth Certified Scale Pill */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-500/20 text-xs font-bold">
                <div className="flex items-center space-x-1.5 text-slate-700 dark:text-slate-300 text-[11px]">
                  <FaCompass className="text-emerald-500 animate-spin" />
                  <span>Driver is 1.4 km away • ETA 12 mins</span>
                </div>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black">
                  ON TIME
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-400/20 text-xs font-bold text-blue-900 dark:text-blue-300">
                <div className="flex items-center space-x-1.5 text-[11px]">
                  <FaBluetooth className="text-blue-500" />
                  <span>Bluetooth Digital Scale: Live Sync Ready</span>
                </div>
                <span className="text-[9px] font-mono text-blue-600 font-black">CERTIFIED</span>
              </div>
            </div>

            {/* Contact Driver Controls */}
            <div className="flex items-center space-x-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  if (onOpenChat) {
                    onOpenChat();
                  } else {
                    window.dispatchEvent(new CustomEvent('open-driver-chat'));
                  }
                }}
                className="flex-1 py-1.5 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-black flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer active:scale-95 transition"
              >
                <FaComments />
                <span>Chat Driver</span>
              </button>
              <a
                href="tel:+919876543210"
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-black flex items-center justify-center space-x-1 shadow-xs cursor-pointer active:scale-95 transition"
              >
                <FaPhone />
                <span>Call</span>
              </a>
            </div>

            {/* 4-Step Stepper */}
            <div className="pt-2 border-t border-emerald-500/20">
              <div className="grid grid-cols-4 gap-1 text-center">
                <div>
                  <div className="h-1.5 rounded-full bg-emerald-500"></div>
                  <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400 mt-1 block">1. Booked</span>
                </div>
                <div>
                  <div className="h-1.5 rounded-full bg-emerald-500"></div>
                  <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400 mt-1 block">2. Assigned</span>
                </div>
                <div>
                  <div className={`h-1.5 rounded-full ${['accepted', 'en_route', 'in_progress', 'completed'].includes(currentActivePickup.status) ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'}`}></div>
                  <span className="text-[9px] font-bold text-slate-500 mt-1 block">3. En Route</span>
                </div>
                <div>
                  <div className={`h-1.5 rounded-full ${currentActivePickup.status === 'completed' ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'}`}></div>
                  <span className="text-[9px] font-bold text-slate-500 mt-1 block">4. Collected</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/my-pickups')}
              className="w-full py-2 bg-emerald-600 text-white rounded-xl text-xs font-black shadow-sm flex items-center justify-center space-x-1.5 active:scale-98 transition cursor-pointer"
            >
              <FaTruck />
              <span>Open Detailed Live Route Map</span>
            </button>
          </div>
        )}

        {/* 8. SMART SCRAP BUYBACK CALCULATOR & LIVE RATES */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 flex items-center justify-center text-sm">
                <FaCalculator />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Live Scrap Calculator
                </h4>
                <p className="text-[10px] text-slate-400">Current Market Rates / kg</p>
              </div>
            </div>
            <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
              Chennai Spot Rates
            </span>
          </div>

          {/* Category Chips */}
          <div className="grid grid-cols-3 gap-1.5">
            {Object.entries(SCRAP_RATES).map(([key, item]) => {
              const isSelected = activeCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    updateCategory(key);
                  }}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-emerald-500/10 border-emerald-500 text-slate-900 dark:text-white shadow-xs' 
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{item.icon}</span>
                    <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400">
                      ₹{item.ratePerKg}
                    </span>
                  </div>
                  <span className="text-[10px] font-black block truncate mt-0.5">{item.name}</span>
                </button>
              );
            })}
          </div>

          {/* Weight Range Slider */}
          <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <div className="flex justify-between items-center text-xs font-black">
              <span className="text-slate-600 dark:text-slate-300">Weight:</span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-[11px]">
                {activeWeight} kg
              </span>
            </div>
            <input 
              type="range"
              min="2"
              max="100"
              step="1"
              value={activeWeight}
              onChange={(e) => updateWeight(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex justify-between text-[8px] font-bold text-slate-400">
              <span>2 kg (Min)</span>
              <span>25 kg</span>
              <span>50 kg</span>
              <span>100 kg (Bulk)</span>
            </div>
          </div>

          {/* Instant Estimation and 1-Click Sell Scrap */}
          <div className="flex items-center justify-between p-3 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 rounded-2xl border border-emerald-500/30">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 block">Estimated Payout</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                ₹{activeWeight * currentScrap.ratePerKg}
              </span>
              <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 ml-1.5">
                +{(activeWeight * currentScrap.ptsPerKg)} pts
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(20);
                navigate(`/schedule-pickup?category=${activeCategory}&weight=${activeWeight}`);
              }}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-sm flex items-center space-x-1 cursor-pointer active:scale-95"
            >
              <span>Sell Scrap</span>
              <FaArrowRight className="text-[10px]" />
            </button>
          </div>
        </div>

        {/* 9. 7-DAY GREEN STREAK & MISSIONS */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center text-sm">
                <FaFire className="animate-pulse" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  {streakDays}-Day Green Streak
                </h4>
                <p className="text-[10px] text-slate-400">Today: {todayFormattedName}, {todayFormattedDate}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(30);
                if (onClaimStreak) onClaimStreak();
              }}
              disabled={streakClaimed}
              className={`px-3 py-1 rounded-xl text-xs font-black transition cursor-pointer ${
                streakClaimed 
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default' 
                  : 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm'
              }`}
            >
              {streakClaimed ? 'Claimed ✓' : 'Claim +10 Pts'}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
              <div 
                key={idx}
                className="p-1 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col items-center"
              >
                <span className="text-[8px] font-bold text-slate-400">{day}</span>
                <span className="text-xs mt-0.5">
                  {idx < streakDays ? '🔥' : '⚪'}
                </span>
              </div>
            ))}
          </div>

          {quests && quests.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-black uppercase text-slate-400 block">Daily Eco Quests</span>
              {quests.slice(0, 2).map((q) => (
                <div 
                  key={q.id}
                  className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="text-xs">{q.icon || '🌱'}</span>
                    <div className="min-w-0">
                      <span className={`text-[11px] font-bold block truncate ${q.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {q.title}
                      </span>
                      <span className="text-[9px] text-emerald-600 font-extrabold">+{q.points} EcoPoints</span>
                    </div>
                  </div>

                  {q.completed ? (
                    <span className="text-emerald-500 text-xs font-black">✓</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(20);
                        if (onCompleteQuest) onCompleteQuest(q);
                      }}
                      className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-black cursor-pointer active:scale-95"
                    >
                      Start
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 10. UNIFIED VIRTUAL TREE & ENVIRONMENTAL IMPACT BENTO */}
        <div className="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-500/30 rounded-3xl p-4 text-white shadow-md space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm">
                <FaSeedling className="animate-bounce" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">
                  Virtual Tree & Verified Impact
                </h4>
                <p className="text-[10px] text-emerald-300 font-medium">{treeStage.stageTag || 'Level 2'}: {treeStage.name}</p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  if (onOpenCert) onOpenCert();
                }}
                className="px-2 py-1 bg-amber-500/20 text-amber-300 rounded-lg text-[10px] font-black border border-amber-500/30 flex items-center space-x-1 cursor-pointer"
              >
                <FaCertificate />
                <span>Cert</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  if (onOpenStory) onOpenStory();
                }}
                className="px-2 py-1 bg-emerald-500/20 text-emerald-300 rounded-lg text-[10px] font-black border border-emerald-500/30 flex items-center space-x-1 cursor-pointer"
              >
                <FaShareAlt />
                <span>Story</span>
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-3 bg-slate-950/60 p-3 rounded-2xl border border-emerald-500/20">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-emerald-400/40 ring-2 ring-emerald-500/20 shrink-0 shadow-lg">
              <img 
                src="/images/citizen/virtual_eco_tree.jpg" 
                alt="Virtual Eco Tree" 
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 space-y-1">
              <div className="flex justify-between text-[10px] font-black text-emerald-300">
                <span>Tree Maturity Progress</span>
                <span>{treeStage.pct || 65}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-emerald-500/30">
                <div 
                  className="bg-gradient-to-r from-emerald-400 to-teal-300 h-full rounded-full" 
                  style={{ width: `${treeStage.pct || 65}%` }}
                />
              </div>
              <p className="text-[9px] text-slate-300 pt-0.5">
                Total Diverted: <strong className="text-white font-black">{totalKgNumber} kg</strong>
              </p>
            </div>
          </div>

          {/* 4 Core Environmental Badges Grid */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="p-2.5 bg-white/5 rounded-xl border border-white/10 flex items-center space-x-2">
              <span className="text-base">🌳</span>
              <div>
                <span className="text-xs font-black text-white block">{analytics?.treesPlanted || 142} Trees</span>
                <span className="text-[8px] text-slate-400 font-bold">Planted</span>
              </div>
            </div>
            <div className="p-2.5 bg-white/5 rounded-xl border border-white/10 flex items-center space-x-2">
              <span className="text-base">🌊</span>
              <div>
                <span className="text-xs font-black text-white block">{analytics?.plasticRecoveredKg || 380} kg</span>
                <span className="text-[8px] text-slate-400 font-bold">Ocean Plastic</span>
              </div>
            </div>
            <div className="p-2.5 bg-white/5 rounded-xl border border-white/10 flex items-center space-x-2">
              <span className="text-base">🚇</span>
              <div>
                <span className="text-xs font-black text-white block">{analytics?.metroKm || '1,250'} km</span>
                <span className="text-[8px] text-slate-400 font-bold">Clean Commute</span>
              </div>
            </div>
            <div className="p-2.5 bg-white/5 rounded-xl border border-white/10 flex items-center space-x-2">
              <span className="text-base">⚡</span>
              <div>
                <span className="text-xs font-black text-white block">{analytics?.co2Reduced || '24.5'} kg</span>
                <span className="text-[8px] text-slate-400 font-bold">CO2 Offset</span>
              </div>
            </div>
          </div>
        </div>

        {/* 11. REPORT ROADSIDE DUMPING BANNER (With 3D GPS Alert Badge) */}
        <div className="p-3.5 bg-gradient-to-r from-rose-500/10 to-orange-500/10 border border-rose-500/20 rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-rose-400/30 ring-2 ring-rose-500/20 shrink-0 shadow-md">
              <img 
                src="/images/citizen/dump_alert_badge.jpg" 
                alt="Dump Alert" 
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h5 className="text-xs font-black text-rose-900 dark:text-rose-200">
                Spotted Roadside Trash?
              </h5>
              <p className="text-[10px] text-rose-700 dark:text-rose-400">
                Snap geo-tagged photo & alert municipality
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(20);
              navigate('/report-dump');
            }}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black shadow-sm cursor-pointer active:scale-95 transition shrink-0"
          >
            Report
          </button>
        </div>


      </div>

      {/* 12. ELEVATED STICKY BOTTOM NAVIGATION BAR WITH CENTER FAB */}
      <MobileCitizenNav />

      {/* NOTIFICATION MODAL */}
      <AnimatePresence>
        {showNotificationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <FaBell className="text-emerald-500" />
                  <span>Citizen Notifications</span>
                </h3>
                <button onClick={() => setShowNotificationModal(false)} className="text-slate-400 p-1">
                  <FaTimes />
                </button>
              </div>

              <div className="space-y-2 text-xs">

                {/* 🌅 MORNING 6:00 AM WASTE REMINDER CARD */}
                <div className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/40 rounded-2xl border border-amber-400/40 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-base">🌅</span>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">6:00 AM Daily Waste Reminder</h4>
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold block">Daily Waste Segregation & Doorstep Pickup</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !morningReminderActive;
                        setMorningReminderActive(next);
                        setMorningReminderEnabled(next);
                        triggerHaptic(15);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${
                        morningReminderActive 
                          ? 'bg-emerald-500 text-white shadow-xs' 
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                      }`}
                    >
                      {morningReminderActive ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    Good morning! Please keep today's segregated recyclable waste ready outside. Our clean EV vehicle will arrive in your neighborhood shortly! ♻️
                  </p>

                  <div className="pt-1.5 flex items-center justify-between border-t border-amber-200/60 dark:border-amber-900/40">
                    <span className="text-[9px] text-slate-400 font-bold">Next Alert: 6:00 AM</span>
                    <button
                      type="button"
                      onClick={async () => {
                        triggerHaptic(25);
                        setShowMorningWasteBanner(true);
                        await triggerMorningWasteNotification({ isTest: true, addToast, triggerBackend: true });
                      }}
                      className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-95 text-white rounded-xl font-black text-[10px] flex items-center space-x-1 shadow-sm cursor-pointer"
                    >
                      <span>⚡ Test Notification Now</span>
                    </button>
                  </div>
                </div>
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-500/20">
                  <p className="font-bold text-slate-900 dark:text-white">🔔 Welcome to EcoReward!</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Turn household scrap into EcoPoints & direct bank cash payouts.</p>
                </div>
                <div className="p-2.5 bg-sky-50 dark:bg-sky-950/40 rounded-xl border border-sky-500/20">
                  <p className="font-bold text-slate-900 dark:text-white">🚚 Daily Doorstep Pickup Active</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">EV Drivers are collecting dry scrap across Chennai zones.</p>
                </div>
              </div>

              <button 
                onClick={() => setShowNotificationModal(false)}
                className="w-full py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Guaranteed Self-contained Modals */}
      <UPIPayoutModal
        isOpen={localUpiOpen}
        onClose={() => setLocalUpiOpen(false)}
        userPoints={walletPoints}
        onPayoutSuccess={(updatedPts) => {
          setBonusPoints(prev => prev - (walletPoints - updatedPts));
        }}
      />
    </div>
  );
};

export default MobileEcoHome;
