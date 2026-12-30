import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDistrict } from '../../context/DistrictContext';
import UserLayout from '../../components/UserLayout';
import api from '../../utils/api';
import GoogleRouteMap from '../../components/GoogleRouteMap';
import AIWasteScannerModal from '../../components/AIWasteScannerModal';
import DriverChatModal from '../../components/DriverChatModal';
import GreenCertificateModal from '../../components/GreenCertificateModal';
import UPIPayoutModal from '../../components/UPIPayoutModal';
import EcoStoryModal from '../../components/EcoStoryModal';
import MobileEcoHome from '../../components/MobileEcoHome';
import { setupMorningWasteReminder } from '../../utils/morningWasteReminder';
import DailySpinWheelModal from '../../components/DailySpinWheelModal';
import LiveUberPickupTracker from '../../components/LiveUberPickupTracker';
import { triggerConfetti } from '../../utils/confetti';
import { soundFx } from '../../utils/audioFeedback';
import { triggerHaptic } from '../../utils/mobileNative';
import { 
  FaCoins, FaTruck, FaLeaf, FaCheckCircle, FaCalendarPlus, FaCamera, 
  FaComments, FaPhone, FaFire, FaCalculator, FaSeedling, FaCarSide, 
  FaLightbulb, FaWater, FaCheck, FaAward, FaTrashAlt, FaChevronRight,
  FaArrowRight, FaWallet, FaShieldAlt, FaClock, FaRoute, FaBolt, FaShareAlt
} from 'react-icons/fa';

const SCRAP_RATES = {
  plastics: { name: 'PET Bottles & Plastics', ratePerKg: 18, ptsPerKg: 3, icon: '🧴', badge: 'High Demand' },
  cardboard: { name: 'Cardboard & Paper', ratePerKg: 14, ptsPerKg: 2, icon: '📦', badge: 'Popular' },
  metals: { name: 'Metals & Tin Cans', ratePerKg: 34, ptsPerKg: 5, icon: '🥫', badge: 'Top Cash' },
  ewaste: { name: 'E-Waste & Gadgets', ratePerKg: 48, ptsPerKg: 10, icon: '💻', badge: '2X Monsoon Bonus' },
  glass: { name: 'Glass Containers', ratePerKg: 6, ptsPerKg: 1, icon: '🍾', badge: 'Eco Classic' }
};

const SEGREGATION_ITEMS = {
  plastic_bottle: {
    id: 'plastic_bottle',
    name: 'PET Beverage Bottle',
    binColor: 'blue',
    binName: 'Blue Bin (Dry Recyclables)',
    icon: '🧴',
    tag: 'Dry Recyclable',
    instructions: 'Empty leftover liquid, rinse lightly, crush flat, and keep caps on.',
    impact: 'Diverted from ocean landfill; recycled into green textiles & bottles.',
    reward: '+18 ₹/kg • +3 EcoPts'
  },
  food_peels: {
    id: 'food_peels',
    name: 'Vegetable & Fruit Peels',
    binColor: 'green',
    binName: 'Green Bin (Wet / Compost)',
    icon: '🥬',
    tag: 'Wet Compostable',
    instructions: 'Keep separate from plastic bags; sent directly to community aerobic compost pits.',
    impact: 'Decomposes in 21 days into rich organic fertilizer.',
    reward: '+10 EcoPts / drop'
  },
  used_battery: {
    id: 'used_battery',
    name: 'Batteries & Lithium Cells',
    binColor: 'red',
    binName: 'Red Bin (Domestic Hazardous)',
    icon: '🔋',
    tag: 'Hazardous Waste',
    instructions: 'Place tape over both terminals to prevent short-circuit sparks.',
    impact: 'Prevents toxic heavy metal leaching into groundwater.',
    reward: '+20 EcoPts / item'
  },
  cardboard_box: {
    id: 'cardboard_box',
    name: 'E-Commerce Delivery Carton',
    binColor: 'blue',
    binName: 'Blue Bin (Dry Recyclables)',
    icon: '📦',
    tag: 'Dry Recyclable',
    instructions: 'Flatten carton boxes, remove packing tape, and bundle flat.',
    impact: 'Saves 17 mature trees and 7,000 gallons of water per ton recycled.',
    reward: '+14 ₹/kg • +2 EcoPts'
  }
};

const UserDashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { realtimeData } = useSocket() || {};
  const navigate = useNavigate();

  const [pickups, setPickups] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const { t } = useLanguage() || { t: (k) => k };
  const { currentDistrict } = useDistrict() || {};

  // Modals state
  const [showAiScanner, setShowAiScanner] = useState(false);
  const [showDriverChat, setShowDriverChat] = useState(false);
  const [showGreenCert, setShowGreenCert] = useState(false);
  const [showUpiPayout, setShowUpiPayout] = useState(false);
  const [showEcoStory, setShowEcoStory] = useState(false);
  const [showSpinWheel, setShowSpinWheel] = useState(false);

  // Virtual Tree Growth Stage Calculation
  const totalKgNumber = parseFloat(analytics?.totalRecycledKg || '48.5') || 48.5;
  const treeStage = useMemo(() => {
    if (totalKgNumber < 20) {
      return { level: 1, name: 'Sprouting Seedling', stageTag: 'Stage 1/5', icon: '🌱', nextGoal: 20, pct: Math.min(100, Math.round((totalKgNumber / 20) * 100)), remaining: (20 - totalKgNumber).toFixed(1) };
    }
    if (totalKgNumber < 50) {
      return { level: 2, name: 'Vibrant Sprout', stageTag: 'Stage 2/5', icon: '🌿', nextGoal: 50, pct: Math.min(100, Math.round(((totalKgNumber - 20) / 30) * 100)), remaining: (50 - totalKgNumber).toFixed(1) };
    }
    if (totalKgNumber < 100) {
      return { level: 3, name: 'Young Sapling', stageTag: 'Stage 3/5', icon: '🌳', nextGoal: 100, pct: Math.min(100, Math.round(((totalKgNumber - 50) / 50) * 100)), remaining: (100 - totalKgNumber).toFixed(1) };
    }
    if (totalKgNumber < 250) {
      return { level: 4, name: 'Flourishing Tree', stageTag: 'Stage 4/5', icon: '🌲', nextGoal: 250, pct: Math.min(100, Math.round(((totalKgNumber - 100) / 150) * 100)), remaining: (250 - totalKgNumber).toFixed(1) };
    }
    return { level: 5, name: 'Ancient Forest Guardian', stageTag: 'Max Stage', icon: '🏞️', nextGoal: 500, pct: 100, remaining: '0' };
  }, [totalKgNumber]);

  // Real-Time Dynamic Date & 7-Day Week Calculation
  const now = new Date();
  const currentDayIndex = (now.getDay() + 6) % 7; // Monday = 0, Tuesday = 1, ..., Sunday = 6
  const todayFormattedName = now.toLocaleDateString('en-US', { weekday: 'long' });
  const todayFormattedDate = now.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

  // Check if today's streak has been claimed today in this browser
  const [streakClaimed, setStreakClaimed] = useState(() => {
    try {
      return localStorage.getItem('ecoreward_streak_claimed_date') === new Date().toDateString();
    } catch {
      return false;
    }
  });

  const baseStreakDays = Math.max(1, currentDayIndex);
  const [streakDays, setStreakDays] = useState(() => {
    const isClaimed = localStorage.getItem('ecoreward_streak_claimed_date') === new Date().toDateString();
    return baseStreakDays + (isClaimed ? 1 : 0);
  });

  // Dynamically compute the 7 days of the current week (Monday to Sunday) with actual dates
  const weekDays = useMemo(() => {
    const monday = new Date(now);
    monday.setDate(now.getDate() - currentDayIndex);
    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const shortNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return dayLabels.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const isToday = idx === currentDayIndex;
      const isPast = idx < currentDayIndex;
      const isDone = isPast || (isToday && streakClaimed);

      return {
        label,
        shortName: shortNames[idx],
        dateNum: d.getDate(),
        isToday,
        isPast,
        isDone
      };
    });
  }, [currentDayIndex, streakClaimed]);

  const [quests, setQuests] = useState([
    { id: 1, title: 'Segregate Dry & Wet Household Waste', points: 15, completed: true, icon: '♻️' },
    { id: 2, title: 'Scan 1 Scrap Item with AI Vision', points: 20, completed: false, icon: '📷', action: 'scanner' },
    { id: 3, title: 'Book Doorstep Eco Collection', points: 50, completed: false, icon: '🚛', action: 'pickup' },
  ]);

  // Scrap Calculator State
  const [calcWeight, setCalcWeight] = useState(12);
  const [calcCategory, setCalcCategory] = useState('plastics');

  // Segregation Helper
  const [selectedSegKey, setSelectedSegKey] = useState('plastic_bottle');

  // Real-time Socket Listener
  useEffect(() => {
    const handlePickupUpdated = (data) => {
      const updatedPickup = data?.latestPickup || data;
      if (!updatedPickup || !updatedPickup._id) return;

      setPickups(prev => {
        const idx = prev.findIndex(p => p._id === updatedPickup._id);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], ...updatedPickup };
          return updated;
        }
        return [updatedPickup, ...prev];
      });

      if (updatedPickup.status === 'completed') {
        const pts = updatedPickup.pointsAwarded || 175;
        addToast(`🎉 Pickup Completed! +${pts} EcoPoints credited to your wallet.`, 'success', 'Pickup Verified');
      } else if (updatedPickup.status === 'accepted') {
        addToast(`Driver ${updatedPickup.driver?.user?.name || 'Karthik'} accepted your collection request!`, 'info', 'Driver Assigned');
      }
    };

    if (realtimeData?.latestPickup) {
      handlePickupUpdated(realtimeData.latestPickup);
    }
  }, [realtimeData?.latestPickup]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [pickupRes, transRes] = await Promise.all([
          api.get('/user/pickups'),
          api.get('/user/transactions')
        ]);

        let pickupList = [];
        if (pickupRes.data?.success) {
          pickupList = pickupRes.data.data;
          setPickups(pickupList);
        }
        if (transRes.data?.success) {
          setTransactions(transRes.data.data.slice(0, 4));
        }

        const completed = pickupList.filter(p => p.status === 'completed');
        const pending = pickupList.filter(p => p.status === 'pending');
        const active = pickupList.filter(p => p.status === 'assigned' || p.status === 'accepted');

        let totalWeight = 0;
        completed.forEach(p => {
          totalWeight += p.actualWeight || p.estimatedWeight || 0;
        });

        const co2Reduced = (totalWeight * 1.5).toFixed(1);
        const treesSaved = (totalWeight * 0.017).toFixed(2);

        setAnalytics({
          completedCount: completed.length,
          pendingCount: pending.length,
          activeCount: active.length,
          todayCount: pickupList.filter(p => new Date(p.pickupDate || p.createdAt).toDateString() === new Date().toDateString()).length,
          walletPoints: user?.points || 0,
          co2Reduced,
          treesSaved,
          totalRewards: (user?.points || 0).toString(),
          totalRecycledKg: totalWeight.toFixed(1)
        });
      } catch (err) {
        console.error('Failed to load user dashboard data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleClaimStreak = () => {
    if (streakClaimed) return;
    try {
      localStorage.setItem('ecoreward_streak_claimed_date', new Date().toDateString());
    } catch {}
    setStreakClaimed(true);
    setStreakDays(prev => prev + 1);
    setAnalytics(prev => prev ? ({ ...prev, walletPoints: (prev.walletPoints || 0) + 10 }) : prev);
    triggerHaptic(50);
    triggerConfetti();
    soundFx.playSuccessChime();
    addToast(`🎉 ${todayFormattedName} Streak Bonus Claimed! +10 EcoPoints added to your wallet.`, 'success', 'Daily Streak Claimed');
  };

  const handleCompleteQuest = (q) => {
    if (q.completed) return;
    if (q.action === 'scanner') {
      setShowAiScanner(true);
    } else if (q.action === 'pickup') {
      navigate('/schedule-pickup');
      return;
    }
    setQuests(prev => prev.map(item => item.id === q.id ? { ...item, completed: true } : item));
    setAnalytics(prev => prev ? ({ ...prev, walletPoints: (prev.walletPoints || 0) + q.points }) : prev);
    triggerHaptic(40);
    triggerConfetti();
    soundFx.playSuccessChime();
    addToast(`Mission Completed: "${q.title}"! +${q.points} EcoPoints added.`, 'success', 'Quest Unlocked');
  };

  const activePickup = pickups.find(p => p.status !== 'completed' && p.status !== 'cancelled') || null;
  const lastCompletedPickup = pickups.find(p => p.status === 'completed') || {
    weight: 8.5,
    wasteCategory: 'Plastics & Paper',
    categoryKey: 'plastics'
  };

  const currentPoints = analytics?.walletPoints ?? user?.points ?? 0;
  const inrEquivalent = Math.round(currentPoints * 0.25);

  // Global modal triggers from MobileCitizenNav or other components
  useEffect(() => {
    const handleScanner = () => setShowAiScanner(true);
    const handleCert = () => setShowGreenCert(true);
    const handleStory = () => setShowEcoStory(true);
    const handleUpi = () => setShowUpiPayout(true);
    const handleChat = () => setShowDriverChat(true);

    window.addEventListener('open-ai-scanner', handleScanner);
    window.addEventListener('open-green-certificate', handleCert);
    window.addEventListener('open-eco-story', handleStory);
    window.addEventListener('open-upi-payout', handleUpi);
    window.addEventListener('open-driver-chat', handleChat);
    const handleSpin = () => setShowSpinWheel(true);
    window.addEventListener('open-spin-wheel', handleSpin);

    return () => {
      window.removeEventListener('open-ai-scanner', handleScanner);
      window.removeEventListener('open-green-certificate', handleCert);
      window.removeEventListener('open-eco-story', handleStory);
      window.removeEventListener('open-upi-payout', handleUpi);
      window.removeEventListener('open-driver-chat', handleChat);
      window.removeEventListener('open-spin-wheel', handleSpin);
    };
  }, []);

  // Initialize automated 6:00 AM daily waste reminder and device push registration
  useEffect(() => {
    const cleanupReminder = setupMorningWasteReminder(addToast, user?._id);
    return () => {
      if (typeof cleanupReminder === 'function') cleanupReminder();
    };
  }, [user?._id]);

  return (
    <>
      {/* 📱 MOBILE VIEW: Exact Native Screen with complete options */}
      <div className="block md:hidden">
        <MobileEcoHome 
          pickups={pickups} 
          analytics={analytics}
          activePickup={activePickup}
          onPickupCreated={(newPickup) => {
            setPickups(prev => [newPickup, ...prev]);
            handlePickupUpdated(newPickup);
          }}
          onOpenScanner={() => setShowAiScanner(true)}
          onOpenUpi={() => setShowUpiPayout(true)}
          onOpenCert={() => setShowGreenCert(true)}
          onOpenStory={() => setShowEcoStory(true)}
          onOpenChat={() => setShowDriverChat(true)}
          onOpenSpin={() => setShowSpinWheel(true)}
          streakDays={streakDays}
          streakClaimed={streakClaimed}
          onClaimStreak={handleClaimStreak}
          todayFormattedName={todayFormattedName}
          todayFormattedDate={todayFormattedDate}
          weekDays={weekDays}
          quests={quests}
          onCompleteQuest={handleCompleteQuest}
          treeStage={treeStage}
          totalKgNumber={totalKgNumber}
          calcCategory={calcCategory}
          setCalcCategory={setCalcCategory}
          calcWeight={calcWeight}
          setCalcWeight={setCalcWeight}
          SCRAP_RATES={SCRAP_RATES}
          SEGREGATION_ITEMS={SEGREGATION_ITEMS}
          selectedSegKey={selectedSegKey}
          setSelectedSegKey={setSelectedSegKey}
        />
      </div>

      {/* 💻 DESKTOP WORKSPACE VIEW */}
      <div className="hidden md:block">
        <UserLayout>
          <div className="space-y-6 w-full pb-8">
        
        {/* Citizen Dashboard Hero */}
        <div className="brand-panel p-6 sm:p-7">
          <div className="brand-grid" aria-hidden="true" />
          <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex max-w-3xl items-start gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div className="h-16 w-16 overflow-hidden rounded-[20px] border border-white/15 bg-white/10 sm:h-20 sm:w-20">
                  <img src="/images/hand_holding_sprout.jpg" alt="Eco level" className="h-full w-full object-cover" />
                </div>
                <span className="absolute -bottom-1.5 -right-1.5 rounded-full bg-[#D7F27C] px-2 py-0.5 text-[10px] font-bold text-[#0B2A1E]">LVL 4</span>
              </div>
              <div className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="brand-kicker">Citizen dashboard</span>
                  <span className="brand-chip"><FaLeaf className="h-2.5 w-2.5 text-[#D7F27C]" aria-hidden="true" /> Eco Guardian</span>
                </div>
                <h1 className="font-display text-[26px] font-bold leading-[1.08] tracking-[-0.03em] text-[#F3F8F2] sm:text-[32px]">
                  Welcome back, <span className="text-[#D7F27C]">{user?.name ? user.name.split(' ')[0] : 'Citizen'}</span>
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-[#C6D9CD]">Turn household scrap into verified environmental impact, rewards, and a cleaner {currentDistrict?.name || 'local'} community.</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="brand-chip">{currentDistrict?.name || 'Coimbatore'} • AQI 54</span>
                  <span className="brand-chip">Good &amp; clean air</span>
                  <span className="brand-chip">29°C pleasant</span>
                </div>
              </div>
            </div>
            <div className="flex w-full items-center justify-between gap-3 sm:gap-4 xl:w-auto xl:justify-end">
              <div className="flex flex-wrap items-center gap-2.5">
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => navigate('/schedule-pickup')} className="btn-brand px-5 py-2.5 text-xs">
                  <FaCalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /><span>Schedule pickup</span>
                </motion.button>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowAiScanner(true)} className="btn-brand-ghost px-5 py-2.5 text-xs">
                  <FaCamera className="h-3.5 w-3.5 text-[#D7F27C]" aria-hidden="true" /><span>Scan waste</span>
                </motion.button>
              </div>
              <div className="hidden shrink-0 lg:block">
                <img src="/images/green_truck.png" alt="EcoReward green collection truck" className="w-40 h-auto object-contain xl:w-48" />
              </div>
            </div>
          </div>
        </div>

        {/* ⚡ 1-CLICK FAST REBOOK & DAILY STREAK HUB (Mobile Consistent Design) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* 1-Click Rebook */}
          <div className="flex items-center justify-between rounded-[22px] border border-[#DDE7DD] bg-white p-4 shadow-[0_14px_34px_-24px_rgba(11,42,30,0.35)] dark:border-[#1A3227] dark:bg-[#0C1F17]">
            <div className="flex flex-1 items-center gap-3.5 pr-2">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[16px] border border-[#DDE7DD] bg-[#EEF3EA] dark:border-[#1A3227] dark:bg-white/5">
                <img 
                  src="/images/citizen/rebook_pickup_card.jpg" 
                  alt="" 
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A9A90]">
                  1-click instant rebook
                </span>
                <h4 className="truncate text-xs font-semibold text-[#0B2A1E] dark:text-[#F3F8F2] sm:text-sm">
                  Repeat {lastCompletedPickup?.weight || 8.5} kg {lastCompletedPickup?.wasteCategory || 'Plastics & Paper'}
                </h4>
                <span className="text-[11px] font-medium text-[#0D7A52] dark:text-[#D7F27C]">
                  Quick booking to saved home address
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(20);
                navigate(`/schedule-pickup?category=${encodeURIComponent(lastCompletedPickup?.wasteCategory || 'Plastic')}&weight=${lastCompletedPickup?.weight || 8.5}`);
              }}
              className="shrink-0 cursor-pointer rounded-full bg-[#0B2A1E] px-4 py-2 text-xs font-semibold text-[#F3F8F2] transition-colors hover:bg-[#143B2C] active:scale-95 dark:bg-[#D7F27C] dark:text-[#0B2A1E]"
            >
              Reorder
            </button>
          </div>

          {/* Daily Streak & Wheel */}
          <div className="flex items-center justify-between rounded-[22px] border border-[#DDE7DD] bg-white p-4 shadow-[0_14px_34px_-24px_rgba(11,42,30,0.35)] dark:border-[#1A3227] dark:bg-[#0C1F17]">
            <div className="flex flex-1 items-center gap-3.5 pr-2">
              <div className="icon-tile h-12 w-12 rounded-[16px] text-lg">
                <FaFire aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#0B2A1E] dark:text-[#F3F8F2] sm:text-sm">
                    {streakDays}-day eco streak
                  </span>
                  <span className="rounded-full border border-[#0D7A52]/15 bg-[#0D7A52]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0D7A52] dark:border-[#D7F27C]/20 dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]">
                    +50 pts daily
                  </span>
                </div>
                <span className="block text-[11px] font-medium text-[#5B6B62] dark:text-[#AFC8B9]">
                  Keep your daily streak active to earn a bonus multiplier
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  setShowSpinWheel(true);
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D7F27C] px-3.5 py-2 text-xs font-semibold text-[#0B2A1E] transition-colors hover:bg-[#E4F898] active:scale-95"
              >
                <FaAward className="h-3 w-3" aria-hidden="true" />
                <span>Spin wheel</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4-Metric Bento Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          
          {/* Card 1: Wallet Balance & EcoPoints */}
          <div className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A9A90]">
                EcoPoints balance
              </span>
              <div className="icon-tile h-11 w-11 text-base">
                <FaCoins aria-hidden="true" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold tracking-tight text-[#0B2A1E] dark:text-[#F3F8F2]">
                  {currentPoints}
                </span>
                <span className="text-xs font-semibold text-[#0D7A52] dark:text-[#D7F27C]">pts</span>
              </div>
              <span className="mt-1 block text-xs leading-relaxed text-[#5B6B62] dark:text-[#AFC8B9]">
                ≈ ₹{inrEquivalent} direct bank / UPI cash value
              </span>
            </div>
            <button
              onClick={() => setShowUpiPayout(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0B2A1E] py-2.5 text-xs font-semibold text-[#F3F8F2] transition-colors hover:bg-[#143B2C] dark:bg-[#D7F27C] dark:text-[#0B2A1E]"
            >
              <FaWallet className="text-xs" aria-hidden="true" />
              <span>Redeem UPI cash</span>
            </button>
          </div>

          {/* Card 2: Active Pickup & Status */}
          <div className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A9A90]">
                Active doorstep pickup
              </span>
              <div className="icon-tile h-11 w-11 text-base">
                <FaTruck aria-hidden="true" />
              </div>
            </div>
            {activePickup ? (
              <>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#0D7A52] dark:bg-[#D7F27C]" />
                    <span className="truncate text-sm font-semibold text-[#0B2A1E] dark:text-[#F3F8F2]">
                      {activePickup.driver?.user?.name || 'Driver assigned'}
                    </span>
                  </div>
                  <span className="mt-1 block text-xs text-[#5B6B62] dark:text-[#AFC8B9]">
                    {activePickup.driver?.vehicleNumber || 'Vehicle assigned'} • Status: {activePickup.status}
                  </span>
                </div>
                <Link
                  to="/my-pickups"
                  className="flex cursor-pointer items-center justify-between rounded-full border border-[#0D7A52]/15 bg-[#0D7A52]/10 px-3.5 py-2 text-xs font-semibold text-[#0D7A52] transition-colors hover:bg-[#0D7A52]/15 dark:border-[#D7F27C]/20 dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    <span className="capitalize">{activePickup.status} • Track live</span>
                  </span>
                  {activePickup.otpCode && (
                    <span className="font-mono text-[11px] font-semibold">OTP: {activePickup.otpCode}</span>
                  )}
                </Link>
              </>
            ) : (
              <>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#8A9A90]" />
                    <span className="text-sm font-semibold text-[#0B2A1E] dark:text-[#F3F8F2]">
                      No active pickup
                    </span>
                  </div>
                  <span className="mt-1 block text-xs leading-relaxed text-[#5B6B62] dark:text-[#AFC8B9]">
                    Ready to recycle scrap &amp; earn rewards?
                  </span>
                </div>
                <Link
                  to="/schedule-pickup"
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DDE7DD] bg-white py-2.5 text-xs font-semibold text-[#0B2A1E] transition-colors hover:border-[#0D7A52]/30 dark:border-[#1A3227] dark:bg-white/5 dark:text-[#F3F8F2]"
                >
                  <FaCalendarPlus className="text-xs" aria-hidden="true" />
                  <span>Schedule pickup</span>
                </Link>
              </>
            )}
          </div>

          {/* Card 3: Carbon Diverted & Monthly Target */}
          <div className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A9A90]">
                Carbon diverted
              </span>
              <div className="icon-tile h-11 w-11 text-base">
                <FaLeaf aria-hidden="true" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold tracking-tight text-[#0B2A1E] dark:text-[#F3F8F2]">
                  {analytics?.co2Reduced || '35.3'}
                </span>
                <span className="text-xs font-semibold text-[#0D7A52] dark:text-[#D7F27C]">kg CO₂</span>
              </div>
              <div className="mt-2.5 space-y-1.5">
                <div className="flex justify-between text-[10px] font-medium text-[#5B6B62] dark:text-[#AFC8B9]">
                  <span>Goal: 40 kg</span>
                  <span className="font-semibold text-[#0D7A52] dark:text-[#D7F27C]">71% reached</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3EA] dark:bg-white/10">
                  <div className="h-full rounded-full bg-[#0D7A52] dark:bg-[#D7F27C]" style={{ width: '71%' }}></div>
                </div>
              </div>
            </div>
            <Link 
              to="/redeem"
              className="flex cursor-pointer items-center justify-between gap-2 rounded-full border border-[#DDE7DD] bg-white px-3.5 py-2 text-xs font-medium text-[#0B2A1E] transition-colors hover:border-[#0D7A52]/30 dark:border-[#1A3227] dark:bg-white/5 dark:text-[#F3F8F2]"
            >
              <span className="truncate font-semibold">Reward goal</span>
              <span className="truncate text-[10px] font-medium text-[#5B6B62] dark:text-[#AFC8B9]">
                11.5 kg to ₹250 voucher
              </span>
            </Link>
          </div>

          {/* Card 4: Total Waste Recycled & Certificate */}
          <div className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A9A90]">
                Total recycled
              </span>
              <div className="icon-tile h-11 w-11 text-base">
                <FaAward aria-hidden="true" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold tracking-tight text-[#0B2A1E] dark:text-[#F3F8F2]">
                  {analytics?.totalRecycledKg || 0}
                </span>
                <span className="text-xs font-semibold text-[#0D7A52] dark:text-[#D7F27C]">kg diverted</span>
              </div>
              <span className="mt-1 block text-xs leading-relaxed text-[#5B6B62] dark:text-[#AFC8B9]">
                Across {analytics?.completedCount || 0} verified door collections
              </span>
            </div>
            <button
              onClick={() => setShowGreenCert(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DDE7DD] bg-white py-2.5 text-xs font-semibold text-[#0B2A1E] transition-colors hover:border-[#0D7A52]/30 dark:border-[#1A3227] dark:bg-white/5 dark:text-[#F3F8F2]"
            >
              <FaAward className="text-xs" aria-hidden="true" />
              <span>Official green certificate</span>
            </button>
          </div>

        </div>

        {/* 2-Column Balanced Core Bento Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Scrap Market Estimator, 4-Bin Guide & Activity (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">

            {/* Smart Scrap Value Estimator & Live Rates */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
              
              <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-2xl bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-lg border border-[#0D7A52]/15">
                    <FaCalculator />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                      Live Scrap Buyback Calculator
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                      Real-time market rates across Coimbatore & Tamil Nadu recycling centers
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] border border-[#0D7A52]/15">
                  Live Rates
                </span>
              </div>

              {/* Scrap Category Selector Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {Object.entries(SCRAP_RATES).map(([key, item]) => {
                  const isSelected = calcCategory === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setCalcCategory(key)}
                      className={`p-2.5 rounded-2xl border text-left transition-all relative cursor-pointer ${
                        isSelected
                          ? 'bg-[#0D7A52]/10 border-[#0D7A52]/40 ring-2 ring-[#0D7A52]/20 shadow-xs'
                          : 'bg-white/60 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:border-[#0D7A52]/20'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-lg">{item.icon}</span>
                        <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          ₹{item.ratePerKg}/kg
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-[#0D7A52] dark:text-[#D7F27C] font-extrabold block mt-0.5">
                        +{item.ptsPerKg} Pts/kg
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Slider & Instant Calculation */}
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-800/40 backdrop-blur-md border border-white/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="w-full sm:w-1/2 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Estimated Weight:
                    </span>
                    <span className="text-xs font-black px-2.5 py-0.5 bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] rounded-lg border border-[#0D7A52]/15">
                      {calcWeight} kg
                    </span>
                  </div>
                  <input 
                    type="range"
                    min="2"
                    max="100"
                    step="1"
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#0D7A52]"
                  />
                  <div className="flex justify-between text-[9px] font-bold text-slate-400">
                    <span>2 kg (Min)</span>
                    <span>25 kg</span>
                    <span>50 kg</span>
                    <span>100 kg (Bulk)</span>
                  </div>
                </div>

                <div className="w-full sm:w-1/2 flex items-center justify-between gap-3 p-3 bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-[#0D7A52]/15 shadow-xs">
                  <div>
                    <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">
                      Estimated Payout
                    </span>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-black text-[#0D7A52] dark:text-[#D7F27C]">
                        ₹{calcWeight * SCRAP_RATES[calcCategory].ratePerKg}
                      </span>
                      <span className="text-xs font-bold text-[#0D7A52] dark:text-[#D7F27C]">
                        +{(calcWeight * SCRAP_RATES[calcCategory].ptsPerKg)} Pts
                      </span>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate(`/schedule-pickup?category=${calcCategory}&weight=${calcWeight}`)}
                    className="px-3.5 py-2 bg-[#0B2A1E] hover:bg-[#143B2C] text-[#F3F8F2] font-semibold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5 shrink-0 cursor-pointer"
                  >
                    <span>Sell Scrap</span>
                    <FaArrowRight className="text-[10px]" />
                  </motion.button>
                </div>
              </div>

            </div>

            {/* 4-Bin Waste Segregation Protocol Guide */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-lg border border-[#0D7A52]/15">
                    <FaTrashAlt />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">
                      4-Bin Segregation Guide
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Official Tamil Nadu Solid Waste Management Protocol
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] border border-[#0D7A52]/15">
                  Standard Protocol
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {Object.values(SEGREGATION_ITEMS).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedSegKey(item.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 border cursor-pointer ${
                      selectedSegKey === item.id
                        ? 'bg-[#0B2A1E] text-[#F3F8F2] border-transparent shadow-xs'
                        : 'bg-white/60 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#0D7A52]/20'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>

              {SEGREGATION_ITEMS[selectedSegKey] && (
                <div className="p-4 rounded-2xl bg-white/60 dark:bg-slate-800/50 border border-white/80 dark:border-slate-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 dark:text-white text-xs">
                      {SEGREGATION_ITEMS[selectedSegKey].binName}
                    </span>
                    <span className="text-xs font-black text-[#0D7A52] dark:text-[#D7F27C]">
                      {SEGREGATION_ITEMS[selectedSegKey].reward}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {SEGREGATION_ITEMS[selectedSegKey].instructions}
                  </p>
                </div>
              )}
            </div>

            {/* Recent Activity Feed */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-slate-800/50">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-lg border border-[#0D7A52]/15">
                    <FaClock />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">
                      Recent Activity & History
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Your latest waste diversion logs & transactions
                    </p>
                  </div>
                </div>
                <Link to="/my-pickups" className="text-xs font-black text-[#0D7A52] hover:text-[#0B2A1E] dark:text-[#D7F27C] flex items-center space-x-1">
                  <span>View All Pickups</span>
                  <FaArrowRight className="text-[10px]" />
                </Link>
              </div>

              <div className="space-y-2.5 text-xs">
                {pickups && pickups.length > 0 ? (
                  pickups.slice(0, 3).map((p, idx) => (
                    <Link
                      key={p._id || idx}
                      to="/my-pickups"
                      className="flex items-center justify-between p-3.5 bg-white/60 dark:bg-slate-800/40 hover:bg-[#0D7A52]/10 dark:hover:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-800 transition group cursor-pointer"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="h-9 w-9 rounded-xl bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-sm group-hover:scale-110 transition-transform">
                          <FaTruck />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-xs capitalize">
                            {p.wasteType || 'Scrap Material'} Collection
                          </p>
                          <span className="text-[11px] text-slate-400">
                            {p.estimatedWeight || 5} kg • {new Date(p.pickupDate || p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full capitalize ${
                          p.status === 'completed' ? 'bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C]' : 'bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C]'
                        }`}>
                          {p.status}
                        </span>
                        {p.status === 'completed' && (
                          <span className="block text-[11px] font-black text-[#0D7A52] dark:text-[#D7F27C] mt-0.5">
                            +{p.pointsAwarded || 50} pts
                          </span>
                        )}
                      </div>
                    </Link>
                  ))
                ) : (
                  <>
                    <Link
                      to="/my-pickups"
                      className="flex items-center justify-between p-3.5 bg-white/60 dark:bg-slate-800/40 hover:bg-[#0D7A52]/10 dark:hover:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-800 transition cursor-pointer"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="h-9 w-9 rounded-xl bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-sm">
                          <FaCheckCircle />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-xs">Pickup Verified & Weighed</p>
                          <span className="text-[11px] text-slate-400">12.5 kg Dry Waste • Verified</span>
                        </div>
                      </div>
                      <span className="font-black text-[#0D7A52] dark:text-[#D7F27C] text-xs">+45 pts</span>
                    </Link>

                    <Link
                      to="/schedule-pickup"
                      className="flex items-center justify-between p-3.5 bg-white/60 dark:bg-slate-800/40 hover:bg-[#0D7A52]/10 dark:hover:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-800 transition cursor-pointer"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="h-9 w-9 rounded-xl bg-[#0D7A52]/10 text-[#0D7A52] flex items-center justify-center text-sm">
                          <FaTruck />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-xs">Doorstep Recycling Fleet</p>
                          <span className="text-[11px] text-slate-400">EV fleet available in your ward</span>
                        </div>
                      </div>
                      <span className="font-black text-[#0D7A52] dark:text-[#D7F27C] text-xs">Book Now →</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

          </div>

          {/* Right Column: Virtual Tree, Green Streak, Quests & Equivalencies (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Dynamic Virtual Tree Growth & Impact Progression Widget */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 relative overflow-hidden text-slate-900 dark:text-slate-100">
              
              <div className="relative z-10 flex items-center justify-between pb-3 border-b border-slate-200/50 dark:border-slate-800/50">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-[#0D7A52]/10 border border-[#0D7A52]/15 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-lg shadow-xs">
                    <FaSeedling className="animate-bounce" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base">
                        {t('plantTree') || 'Virtual Tree Growth'}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] text-[9px] font-black uppercase tracking-wider border border-[#0D7A52]/15">
                        {treeStage.stageTag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Grows with every kilogram you recycle
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    triggerHaptic(30);
                    setShowEcoStory(true);
                  }}
                  className="px-2.5 py-1 bg-white/80 dark:bg-slate-800 hover:bg-white text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-black border border-white/90 dark:border-slate-700 transition flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <FaShareAlt className="text-[10px] text-[#0D7A52] dark:text-[#D7F27C]" />
                  <span>Story</span>
                </button>
              </div>

              {/* Center Interactive Tree Canvas */}
              <div className="relative z-10 my-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/60 dark:bg-slate-800/50 p-4 rounded-2xl border border-white/80 dark:border-slate-800">
                
                {/* SVG Tree Stage Graphic */}
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
                    {/* Ground Mound */}
                    <ellipse cx="50" cy="88" rx="38" ry="8" fill="#14532d" opacity="0.4" />
                    <ellipse cx="50" cy="86" rx="28" ry="6" fill="#166534" />
                    
                    {treeStage.level === 1 && (
                      <g className="animate-pulse">
                        <path d="M50 86 Q49 70 50 62" stroke="#10b981" strokeWidth="3" strokeLinecap="round" fill="none" />
                        <path d="M50 62 Q38 52 42 42 Q50 50 50 62" fill="#34d399" />
                        <path d="M50 62 Q62 52 58 42 Q50 50 50 62" fill="#10b981" />
                      </g>
                    )}

                    {treeStage.level === 2 && (
                      <g>
                        <path d="M50 86 Q48 64 50 50" stroke="#059669" strokeWidth="4" strokeLinecap="round" fill="none" />
                        <path d="M50 65 Q35 55 38 42 Q48 52 50 65" fill="#34d399" />
                        <path d="M50 60 Q65 50 62 38 Q52 48 50 60" fill="#10b981" />
                        <circle cx="50" cy="46" r="10" fill="#059669" />
                        <circle cx="50" cy="42" r="7" fill="#34d399" />
                      </g>
                    )}

                    {treeStage.level >= 3 && (
                      <g>
                        <path d="M50 86 L48 56 L44 48 M50 64 L56 50" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
                        <circle cx="42" cy="40" r="15" fill="#059669" opacity="0.9" />
                        <circle cx="58" cy="40" r="15" fill="#10b981" opacity="0.9" />
                        <circle cx="50" cy="30" r="18" fill="#34d399" />
                        <circle cx="50" cy="26" r="12" fill="#6ee7b7" opacity="0.7" />
                        {treeStage.level >= 4 && (
                          <>
                            <circle cx="40" cy="32" r="3" fill="#f59e0b" />
                            <circle cx="58" cy="34" r="3" fill="#f59e0b" />
                            <circle cx="48" cy="22" r="2.5" fill="#f59e0b" />
                          </>
                        )}
                      </g>
                    )}
                  </svg>
                </div>

                {/* Tree Metrics & Level Description */}
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-1.5">
                    <span className="text-lg">{treeStage.icon}</span>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">{treeStage.name}</h4>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {treeStage.level === 5 
                      ? 'Congratulations! You have reached maximum tree maturity and diverted hundreds of kilograms.'
                      : `Recycle ${treeStage.remaining} kg more waste to evolve your tree to the next maturity rank.`}
                  </p>

                  {/* Growth Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-400">
                      <span>Maturity Progress</span>
                      <span className="text-[#0D7A52] dark:text-[#D7F27C] font-black">{treeStage.pct}%</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-[#0D7A52] dark:bg-[#D7F27C] h-full rounded-full transition-all duration-500" 
                        style={{ width: `${treeStage.pct}%` }}
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* Mini quick nudge */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span>Total Diverted: <strong className="text-slate-900 dark:text-white font-black">{totalKgNumber} kg</strong></span>
                <button
                  onClick={() => navigate('/schedule-pickup')}
                  className="font-black text-[#0D7A52] dark:text-[#D7F27C] hover:text-[#0B2A1E] dark:hover:text-[#F3F8F2] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Water Tree with Scrap</span>
                  <FaChevronRight className="text-[9px]" />
                </button>
              </div>

            </div>

            {/* Daily Green Streak & Quests */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
              
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/50 dark:border-slate-800/50">
                <div className="flex items-center space-x-3">
                  <div className="icon-tile h-10 w-10 rounded-[14px] text-lg">
                    <FaFire className="animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                        {streakDays}-Day Green Streak
                      </h3>
                      <span className="rounded-full border border-[#0D7A52]/15 bg-[#0D7A52]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0D7A52] dark:border-[#D7F27C]/20 dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]">
                        {todayFormattedName} 🔥
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Today: <strong className="text-[#0D7A52] dark:text-[#D7F27C]">{todayFormattedName}, {todayFormattedDate}</strong>
                    </p>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleClaimStreak}
                  disabled={streakClaimed}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    streakClaimed 
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default border border-slate-200 dark:border-slate-700' 
                      : 'bg-[#0B2A1E] hover:bg-[#143B2C] text-[#F3F8F2] dark:bg-[#D7F27C] dark:text-[#0B2A1E]'
                  }`}
                >
                  {streakClaimed ? 'Claimed ✓' : 'Claim +10 Pts'}
                </motion.button>
              </div>

              {/* Dynamic 7-Day Visual Track with Real Dates */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1">
                  <span>Week of {weekDays[0]?.dateNum} – {weekDays[6]?.dateNum} {todayFormattedDate.split(' ')[1]}</span>
                  <span className="text-[#0D7A52] dark:text-[#D7F27C] font-extrabold flex items-center space-x-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0D7A52] animate-ping"></span>
                    <span>Today is {todayFormattedName}</span>
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {weekDays.map((day, idx) => (
                    <div 
                      key={idx} 
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-2xl text-center border transition-all ${
                        day.isToday
                          ? 'ring-2 ring-[#0D7A52] ring-offset-2 dark:ring-offset-[#0C1F17] font-semibold bg-[#0D7A52]/10 border-[#0D7A52]/40 shadow-sm'
                          : day.isDone
                          ? 'bg-[#0D7A52]/10 border-[#0D7A52]/20 text-[#0D7A52] dark:text-[#D7F27C]' 
                          : 'bg-white/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-black">{day.label}</span>
                      <span className="text-[9px] font-mono font-bold opacity-75">{day.dateNum}</span>
                      <span className="text-xs mt-1">
                        {day.isDone ? '🔥' : day.isToday ? (streakClaimed ? '🔥' : '⚡') : '⚪'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daily Missions */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-600 dark:text-slate-400">
                  <div className="flex items-center space-x-2">
                    <span>Daily Missions</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] text-[10px] font-black">
                      {Math.round((quests.filter(q => q.completed).length / quests.length) * 100)}% Complete
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {quests.filter(q => q.completed).length}/{quests.length} Done
                  </span>
                </div>

                <div className="space-y-2">
                  {quests.map((q) => (
                    <div
                      key={q.id}
                      className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                        q.completed
                          ? 'bg-[#0D7A52]/5 border-[#0D7A52]/15'
                          : 'bg-white/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-[#0D7A52]/20'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-sm shadow-xs border border-slate-200/60 dark:border-slate-700 shrink-0">
                          {q.icon}
                        </div>
                        <div className="min-w-0">
                          <span className={`text-xs font-black block truncate ${q.completed ? 'text-slate-500 dark:text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200'}`}>
                            {q.title}
                          </span>
                          <span className="text-[10px] text-[#0D7A52] dark:text-[#D7F27C] font-extrabold">
                            +{q.points} EcoPoints
                          </span>
                        </div>
                      </div>

                      {q.completed ? (
                        <span className="h-6 w-6 rounded-full bg-[#0D7A52] text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-sm">
                          <FaCheck />
                        </span>
                      ) : (
                        <button
                          onClick={() => handleCompleteQuest(q)}
                          className="shrink-0 cursor-pointer rounded-full bg-[#0B2A1E] px-3.5 py-1.5 text-[11px] font-semibold text-[#F3F8F2] transition-colors hover:bg-[#143B2C] active:scale-95 dark:bg-[#D7F27C] dark:text-[#0B2A1E]"
                        >
                          Start
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Real-World Impact Equivalencies */}
            <div className="glass-card p-5 sm:p-6 rounded-3xl text-slate-900 dark:text-slate-100 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] flex items-center justify-center text-sm border border-[#0D7A52]/15 shadow-xs">
                    <FaLeaf />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white text-sm">Real-World Equivalencies</h3>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">From your 35.3 kg CO₂ reduction</p>
                  </div>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#0D7A52]/10 text-[#0D7A52] dark:text-[#D7F27C] border border-[#0D7A52]/15">
                  Net Positive
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/40 border border-white/80 dark:border-slate-800">
                  <div className="flex items-center space-x-1.5 text-[#0D7A52] dark:text-[#D7F27C] text-xs mb-1">
                    <FaCarSide />
                    <span className="text-[9px] font-bold uppercase text-slate-400">Car Travel</span>
                  </div>
                  <span className="text-base font-black text-slate-900 dark:text-white block">145 km</span>
                  <span className="text-[9px] text-slate-400">Gasoline offset</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/40 border border-white/80 dark:border-slate-800">
                  <div className="flex items-center space-x-1.5 text-lime-600 dark:text-lime-400 text-xs mb-1">
                    <FaSeedling />
                    <span className="text-[9px] font-bold uppercase text-slate-400">Saplings</span>
                  </div>
                  <span className="text-base font-black text-slate-900 dark:text-white block">2.8 Trees</span>
                  <span className="text-[9px] text-slate-400">Nurtured 1 yr</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/40 border border-white/80 dark:border-slate-800">
                  <div className="flex items-center space-x-1.5 text-[#0D7A52] dark:text-[#D7F27C] text-xs mb-1">
                    <FaLightbulb />
                    <span className="text-[9px] font-bold uppercase text-slate-400">Clean Power</span>
                  </div>
                  <span className="text-base font-black text-slate-900 dark:text-white block">230 hrs</span>
                  <span className="text-[9px] text-slate-400">LED power saved</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/40 border border-white/80 dark:border-slate-800">
                  <div className="flex items-center space-x-1.5 text-[#0D7A52] dark:text-[#D7F27C] text-xs mb-1">
                    <FaWater />
                    <span className="text-[9px] font-bold uppercase text-slate-400">Fresh Water</span>
                  </div>
                  <span className="text-base font-black text-slate-900 dark:text-white block">988 L</span>
                  <span className="text-[9px] text-slate-400">Conserved</span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>

        </UserLayout>
      </div>

      {/* Shared Modals - Rendered at root level so they are fully functional on BOTH Mobile & Desktop */}
      {/* 1. AI Waste & QR Scanner Modal */}
      <AIWasteScannerModal 
        isOpen={showAiScanner} 
        onClose={() => setShowAiScanner(false)} 
        onApplyScannedData={(data) => {
          navigate(`/schedule-pickup?category=${data.category}&weight=${data.estimatedWeight}`);
        }}
      />

      {/* 2. Citizen <-> Driver Live Chat Modal */}
      <DriverChatModal
        isOpen={showDriverChat}
        onClose={() => setShowDriverChat(false)}
        pickupId={activePickup?._id || 'mock_doorstep_pickup_1'}
        recipientName={activePickup?.driver?.user?.name || 'Driver Karthik Raja'}
        recipientRole="driver"
      />

      {/* 3. Official Green Citizen Certificate Modal */}
      <GreenCertificateModal
        isOpen={showGreenCert}
        onClose={() => setShowGreenCert(false)}
        totalWeight={analytics?.totalRecycledKg || 0}
        totalCO2={analytics?.co2Reduced || 0}
        points={currentPoints}
      />

      {/* 4. Instant UPI Bank Payout Modal */}
      <UPIPayoutModal
        isOpen={showUpiPayout}
        onClose={() => setShowUpiPayout(false)}
        userPoints={currentPoints}
        onPayoutSuccess={(updatedPts) => {
          setAnalytics(prev => prev ? ({ ...prev, walletPoints: updatedPts }) : prev);
        }}
      />

      {/* 5. Shareable 9:16 Instagram & WhatsApp Story Modal */}
      <EcoStoryModal
        isOpen={showEcoStory}
        onClose={() => setShowEcoStory(false)}
        user={user}
        stats={analytics}
      />

      {/* 6. Daily Spin & Win Wheel Modal */}
      <DailySpinWheelModal
        isOpen={showSpinWheel}
        onClose={() => setShowSpinWheel(false)}
        onRewardWon={(pts) => {
          setAnalytics(prev => prev ? ({ ...prev, walletPoints: (prev.walletPoints || 0) + pts }) : prev);
        }}
      />
    </>
  );
};

export default UserDashboard;
