import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import UserLayout from '../../components/UserLayout';
import {
  FaTrophy, FaCrown, FaUsers, FaLeaf, FaSearch, FaSyncAlt,
  FaRecycle, FaTree, FaMapMarkerAlt, FaArrowRight, FaCheckCircle,
  FaMedal, FaTimes, FaBolt, FaSeedling
} from 'react-icons/fa';
import { Award, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../utils/api';
import { getAvatarUrl, handleAvatarError } from '../../utils/avatar';

const LEAGUES = [
  { name: 'Eco Scout', minPoints: 0, color: 'from-slate-500 to-slate-600', badge: '🌱' },
  { name: 'Green Warrior', minPoints: 300, color: 'from-emerald-500 to-teal-600', badge: '🌿' },
  { name: 'Planet Saver', minPoints: 1000, color: 'from-cyan-500 to-emerald-600', badge: '🌍' },
  { name: 'Eco Hero', minPoints: 2000, color: 'from-teal-500 to-amber-500', badge: '🥇' },
  { name: 'Recycling Champion', minPoints: 5000, color: 'from-amber-400 via-emerald-500 to-teal-600', badge: '🏆' }
];

const getLeagueProgress = (points = 0) => {
  let currentIdx = 0;
  for (let i = 0; i < LEAGUES.length; i++) {
    if (points >= LEAGUES[i].minPoints) currentIdx = i;
  }
  const current = LEAGUES[currentIdx];
  const next = LEAGUES[currentIdx + 1] || null;
  if (!next) {
    return { current, next: null, pct: 100, remaining: 0 };
  }
  const span = Math.max(1, next.minPoints - current.minPoints);
  const gained = Math.max(0, points - current.minPoints);
  return {
    current,
    next,
    pct: Math.min(100, Math.round((gained / span) * 100)),
    remaining: Math.max(0, next.minPoints - points)
  };
};

const Leaderboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const addToastRef = useRef(addToast);
  addToastRef.current = addToast;
  const { realtimeData, isConnected } = useSocket() || {};

  const [activeTab, setActiveTab] = useState('individual'); // 'individual' | 'localities' | 'leagues'
  const [sortBy, setSortBy] = useState('points'); // 'points' | 'weight'
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [localityData, setLocalityData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [localityLoading, setLocalityLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchAllRankings = useCallback(async (showFeedback = false) => {
    setLoading(true);
    setLocalityLoading(true);
    try {
      const [usersRes, localityRes] = await Promise.allSettled([
        api.get('/user/leaderboard'),
        api.get('/advanced/leaderboard/locality')
      ]);

      if (usersRes.status === 'fulfilled' && usersRes.value.data?.success && Array.isArray(usersRes.value.data.data)) {
        setLeaderboardData(usersRes.value.data.data);
      } else {
        setLeaderboardData([]);
      }

      if (localityRes.status === 'fulfilled' && localityRes.value.data?.success && Array.isArray(localityRes.value.data.data)) {
        setLocalityData(localityRes.value.data.data);
      } else {
        setLocalityData([]);
      }

      if (showFeedback && addToastRef.current) {
        addToastRef.current('Rankings synced with live server data.', 'success', 'Leaderboard Updated');
      }
    } catch (err) {
      console.error('Failed to load real-time leaderboard:', err);
      setLeaderboardData([]);
      setLocalityData([]);
    } finally {
      setLoading(false);
      setLocalityLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllRankings(false);
  }, [fetchAllRankings, user?._id]);

  // Live WebSocket updates
  useEffect(() => {
    if (realtimeData?.latestPickup || realtimeData?.lastPointsAwarded) {
      fetchAllRankings(false);
    }
  }, [realtimeData?.latestPickup, realtimeData?.lastPointsAwarded, fetchAllRankings]);

  const sortedUsers = useMemo(() => {
    const list = [...leaderboardData];
    if (sortBy === 'weight') {
      list.sort((a, b) => (Number(b.recycledKg) || 0) - (Number(a.recycledKg) || 0));
    } else {
      list.sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0));
    }
    return list.map((item, idx) => ({
      ...item,
      displayRank: sortBy === 'weight' ? idx + 1 : (item.rank || idx + 1)
    }));
  }, [leaderboardData, sortBy]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedUsers;
    return sortedUsers.filter((i) =>
      i.name?.toLowerCase().includes(q) ||
      i.tier?.toLowerCase().includes(q) ||
      i.badge?.toLowerCase().includes(q)
    );
  }, [sortedUsers, searchQuery]);

  const filteredLocalities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return localityData;
    return localityData.filter((l) =>
      l.name?.toLowerCase().includes(q) ||
      l.city?.toLowerCase().includes(q) ||
      l.badge?.toLowerCase().includes(q)
    );
  }, [localityData, searchQuery]);

  // Identify current user entry & standing
  const currentUserEntry = useMemo(() => {
    if (!user) return null;
    const found = sortedUsers.find((item) => item.isCurrentUser || item._id === user._id);
    if (found) return found;
    return {
      _id: user._id,
      name: user.name || 'Citizen',
      points: Number(user.points) || 0,
      recycledKg: 0,
      displayRank: null
    };
  }, [sortedUsers, user]);

  const myPoints = Number(currentUserEntry?.points ?? user?.points ?? 0);
  const myRecycledKg = Number(currentUserEntry?.recycledKg ?? 0);
  const myCo2Kg = (myRecycledKg * 1.8).toFixed(1);
  const leagueInfo = useMemo(() => getLeagueProgress(myPoints), [myPoints]);

  // Gap to overtake the person directly ahead in the leaderboard
  const nextRankGap = useMemo(() => {
    if (!currentUserEntry?.displayRank || currentUserEntry.displayRank <= 1) return null;
    const myIdx = sortedUsers.findIndex((i) => i.isCurrentUser || i._id === user?._id);
    if (myIdx <= 0) return null;
    const ahead = sortedUsers[myIdx - 1];
    if (!ahead) return null;
    const gapPts = Math.max(1, (Number(ahead.points) || 0) - myPoints + 1);
    return { targetName: ahead.name, targetRank: ahead.displayRank, gapPts };
  }, [sortedUsers, currentUserEntry, user?._id, myPoints]);

  // Honest milestones derived directly from real points & verified weight
  const milestones = useMemo(() => ([
    {
      id: 'm-pts-100',
      name: 'First 100 EcoPoints',
      desc: 'Reach 100 verified EcoPoints from doorstep recycling or onboarding.',
      icon: '🌱',
      current: myPoints,
      target: 100,
      unit: 'pts'
    },
    {
      id: 'm-pts-500',
      name: '500 Points Warrior',
      desc: 'Accumulate 500 EcoPoints across pickups and store participation.',
      icon: '⚡',
      current: myPoints,
      target: 500,
      unit: 'pts'
    },
    {
      id: 'm-pts-2000',
      name: 'Eco Hero League',
      desc: 'Cross 2,000 EcoPoints to enter the top citizen recognition tier.',
      icon: '🥇',
      current: myPoints,
      target: 2000,
      unit: 'pts'
    },
    {
      id: 'm-kg-10',
      name: '10 kg Verified Diverter',
      desc: 'Divert 10 kg of household recyclables away from landfill.',
      icon: '♻️',
      current: Number(myRecycledKg.toFixed(1)),
      target: 10,
      unit: 'kg'
    },
    {
      id: 'm-kg-50',
      name: '50 kg Zero-Waste Hero',
      desc: 'Complete 50 kg of verified plastic, paper, metal, or e-waste pickups.',
      icon: '🛡️',
      current: Number(myRecycledKg.toFixed(1)),
      target: 50,
      unit: 'kg'
    },
    {
      id: 'm-co2-100',
      name: '100 kg Carbon Guardian',
      desc: 'Avoid 100 kg of CO₂ emissions through cumulative circular recycling.',
      icon: '🌳',
      current: Number(myCo2Kg),
      target: 100,
      unit: 'kg CO₂'
    }
  ]), [myPoints, myRecycledKg, myCo2Kg]);

  const top3 = filteredUsers.slice(0, 3);

  return (
    <UserLayout>
      <div className="space-y-6 text-slate-900 dark:text-slate-100">

        {/* Hero Eco-League & Impact Arena Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-emerald-400/20">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-16 h-48 w-48 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md border border-white/25 inline-flex items-center gap-1.5">
                  <FaTrophy className="text-amber-300" aria-hidden="true" />
                  <span>Eco-League Arena</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-300 animate-pulse' : 'bg-amber-300'}`} />
                  <span>{isConnected ? 'Live Sync Active' : 'Verified DB Rankings'}</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                Citizen &amp; City Recycling Leaderboard
              </h1>
              <p className="text-xs sm:text-sm text-emerald-50/90 font-medium leading-relaxed">
                Track real verified EcoPoints, climb the 5-tier circular league ladder, and see how neighborhoods across Tamil Nadu divert waste from landfills.
              </p>
            </div>

            {/* Real League Standing & Next-Tier Progress Card */}
            <div className="w-full lg:w-[360px] rounded-2xl bg-slate-950/45 border border-white/15 p-4 sm:p-5 backdrop-blur-xl shadow-lg space-y-3 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${leagueInfo.current.color} flex items-center justify-center text-2xl shadow-md shrink-0`}>
                    <span aria-hidden="true">{leagueInfo.current.badge}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 block">
                      Your Current League
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-white truncate">
                      {leagueInfo.current.name}
                    </h2>
                  </div>
                </div>
                {currentUserEntry?.displayRank && (
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold uppercase text-white/60 block">Rank</span>
                    <span className="text-xl font-black text-amber-300">#{currentUserEntry.displayRank}</span>
                  </div>
                )}
              </div>

              {/* Next Tier Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-emerald-100">
                    {leagueInfo.next
                      ? `Next: ${leagueInfo.next.name} (${leagueInfo.remaining.toLocaleString()} pts left)`
                      : 'Maximum League Reached!'}
                  </span>
                  <span className="text-amber-300 font-black">{leagueInfo.pct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 transition-all duration-700"
                    style={{ width: `${leagueInfo.pct}%` }}
                  />
                </div>
              </div>

              {/* Real Verified Stats Strip */}
              <div className="grid grid-cols-3 gap-2 pt-1 text-center border-t border-white/10">
                <div>
                  <span className="text-[10px] text-white/60 font-bold block">Points</span>
                  <span className="text-xs font-black text-white">{myPoints.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-white/60 font-bold block">Recycled</span>
                  <span className="text-xs font-black text-emerald-300">{myRecycledKg.toFixed(1)} kg</span>
                </div>
                <div>
                  <span className="text-[10px] text-white/60 font-bold block">CO₂ Offset</span>
                  <span className="text-xs font-black text-amber-300">{myCo2Kg} kg</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Rank Spotlight & Next-Rank Target */}
        {nextRankGap && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-emerald-50 dark:from-amber-950/30 dark:to-emerald-950/30 border border-amber-200/80 dark:border-amber-800/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                You are <span className="font-black text-emerald-700 dark:text-emerald-300">{nextRankGap.gapPts.toLocaleString()} EcoPoints</span> away from passing <span className="font-black">{nextRankGap.targetName}</span> for <span className="font-black">#{nextRankGap.targetRank}</span>!
              </p>
            </div>
            <Link
              to="/schedule-pickup"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition shrink-0"
            >
              <span>Schedule Pickup</span>
              <FaArrowRight className="text-[10px]" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Controls Bar: Tabs, Sort & Search */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Leaderboard sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'individual'}
              onClick={() => setActiveTab('individual')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'individual'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <FaTrophy className={`w-3.5 h-3.5 ${activeTab === 'individual' ? 'text-amber-300' : 'text-amber-500'}`} aria-hidden="true" />
              <span>Citizens Ranking ({leaderboardData.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'localities'}
              onClick={() => setActiveTab('localities')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'localities'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <FaMapMarkerAlt className="w-3.5 h-3.5" aria-hidden="true" />
              <span>City &amp; Locality Arena ({localityData.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'leagues'}
              onClick={() => setActiveTab('leagues')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'leagues'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Leagues &amp; Milestones</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'individual' && (
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-[11px] font-extrabold">
                <button
                  type="button"
                  aria-pressed={sortBy === 'points'}
                  onClick={() => setSortBy('points')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    sortBy === 'points'
                      ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  By Points
                </button>
                <button
                  type="button"
                  aria-pressed={sortBy === 'weight'}
                  onClick={() => setSortBy('weight')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    sortBy === 'weight'
                      ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  By Weight (kg)
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => fetchAllRankings(true)}
              className="touch-target p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 text-xs transition cursor-pointer flex items-center justify-center"
              title="Refresh Live Data"
              aria-label="Refresh leaderboard rankings"
            >
              <FaSyncAlt className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            </button>

            {activeTab !== 'leagues' && (
              <div className="relative flex-1 sm:flex-initial">
                <FaSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={activeTab === 'localities' ? 'Search city or locality...' : 'Search citizen or tier...'}
                  aria-label={activeTab === 'localities' ? 'Search city or locality' : 'Search citizen or tier'}
                  className="pl-8 pr-8 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 w-full sm:w-52"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    aria-label="Clear search"
                  >
                    <FaTimes className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* TAB 1: CITIZENS RANKING */}
        {/* ========================================================= */}
        {activeTab === 'individual' && (
          <div className="space-y-6">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-52 rounded-3xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 animate-pulse p-6" />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 border border-slate-200/80 dark:border-slate-800 text-center space-y-4 shadow-sm">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl border border-emerald-200/70 dark:border-emerald-800">
                  <FaTrophy aria-hidden="true" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {searchQuery ? 'No matching citizens found' : 'No verified leaderboard entries yet'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {searchQuery
                      ? `No ranked citizens matched "${searchQuery}". Try clearing your search filter.`
                      : 'Complete a doorstep recycling pickup to appear on the verified EcoReward leaderboard.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    >
                      Reset Search
                    </button>
                  ) : (
                    <Link
                      to="/schedule-pickup"
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition inline-flex items-center gap-2 shadow-md"
                    >
                      <FaRecycle aria-hidden="true" />
                      <span>Schedule First Pickup</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Top 3 Podium */}
                {top3.length >= 3 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 items-end">
                    {/* Rank 2 (Silver) */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm order-2 md:order-1 flex flex-col items-center text-center space-y-3">
                      <span className="px-3 py-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-black">
                        #2 Silver Recycler
                      </span>
                      <img
                        src={getAvatarUrl(top3[1].avatar, top3[1].name)}
                        onError={(e) => handleAvatarError(e, top3[1].name)}
                        alt={top3[1].name}
                        className="w-16 h-16 rounded-full object-cover ring-4 ring-slate-200 dark:ring-slate-700 shadow-md"
                      />
                      <div>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{top3[1].name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">{top3[1].tier || 'Eco Hero'}</p>
                      </div>
                      <div className="w-full p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 flex justify-around text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-300">{Number(top3[1].recycledKg || 0).toFixed(1)} kg</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-black">+{(top3[1].points || 0).toLocaleString()} pts</span>
                      </div>
                    </div>

                    {/* Rank 1 (Gold Winner Podium) */}
                    <div className="bg-gradient-to-br from-amber-500 via-emerald-600 to-teal-700 rounded-3xl p-6 text-white shadow-xl order-1 md:order-2 flex flex-col items-center text-center space-y-3 relative transform md:-translate-y-2 border border-amber-300/40">
                      <div className="absolute -top-6 -right-6 w-32 h-32 bg-white/15 rounded-full blur-xl pointer-events-none" />
                      <span className="px-3.5 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black shadow-md flex items-center gap-1.5">
                        <FaCrown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>#1 Gold Champion</span>
                      </span>
                      <img
                        src={getAvatarUrl(top3[0].avatar, top3[0].name)}
                        onError={(e) => handleAvatarError(e, top3[0].name)}
                        alt={top3[0].name}
                        className="w-20 h-20 rounded-full object-cover ring-4 ring-amber-300 shadow-xl"
                      />
                      <div>
                        <h3 className="font-black text-white text-lg">{top3[0].name}</h3>
                        <p className="text-xs text-emerald-100 font-bold">{top3[0].tier || 'Recycling Master'}</p>
                      </div>
                      <div className="w-full p-3 bg-black/25 backdrop-blur-md rounded-2xl border border-white/20 flex justify-around text-xs font-extrabold text-white">
                        <span>{Number(top3[0].recycledKg || 0).toFixed(1)} kg Recycled</span>
                        <span className="text-amber-300 font-black">+{(top3[0].points || 0).toLocaleString()} pts</span>
                      </div>
                    </div>

                    {/* Rank 3 (Bronze) */}
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm order-3 md:order-3 flex flex-col items-center text-center space-y-3">
                      <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-black border border-amber-200 dark:border-amber-800">
                        #3 Bronze Recycler
                      </span>
                      <img
                        src={getAvatarUrl(top3[2].avatar, top3[2].name)}
                        onError={(e) => handleAvatarError(e, top3[2].name)}
                        alt={top3[2].name}
                        className="w-16 h-16 rounded-full object-cover ring-4 ring-amber-200 dark:ring-amber-900 shadow-md"
                      />
                      <div>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{top3[2].name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">{top3[2].tier || 'Planet Saver'}</p>
                      </div>
                      <div className="w-full p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 flex justify-around text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-300">{Number(top3[2].recycledKg || 0).toFixed(1)} kg</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-black">+{(top3[2].points || 0).toLocaleString()} pts</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Full Verified Citizens List */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <FaTrophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Verified Citizen Standings</span>
                    </h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                      Sorted by {sortBy === 'weight' ? 'Verified Weight (kg)' : 'EcoPoints'}
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {filteredUsers.map((item, idx) => {
                      const isMe = item.isCurrentUser || (user?._id && item._id === user._id);
                      const rank = item.displayRank;
                      return (
                        <div
                          key={item._id || idx}
                          className={`p-3.5 sm:p-4 rounded-2xl flex items-center justify-between gap-3 transition-all ${
                            isMe
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500/60 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                            <span className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                              rank === 1 ? 'bg-amber-400 text-slate-950' :
                              rank === 2 ? 'bg-slate-300 dark:bg-slate-700 text-slate-900 dark:text-white' :
                              rank === 3 ? 'bg-amber-700 text-white' :
                              'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}>
                              {rank}
                            </span>

                            <img
                              src={getAvatarUrl(item.avatar, item.name)}
                              onError={(e) => handleAvatarError(e, item.name)}
                              alt={item.name}
                              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-emerald-500/20 shrink-0"
                            />

                            <div className="min-w-0">
                              <h4 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2 flex-wrap">
                                <span className="truncate">{item.name}</span>
                                {isMe && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black shrink-0">YOU</span>
                                )}
                              </h4>
                              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block truncate">
                                {item.badge || '🌱 Eco Citizen'} • {Number(item.recycledKg || 0).toFixed(1)} kg Verified
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 block">
                              +{(item.points || 0).toLocaleString()} pts
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              {item.tier || 'Eco Scout'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: CITY & LOCALITY ARENA (REAL COMPLETED PICKUP DATA) */}
        {/* ========================================================= */}
        {activeTab === 'localities' && (
          <div className="space-y-5">
            {localityLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-44 rounded-3xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 animate-pulse p-6" />
                ))}
              </div>
            ) : filteredLocalities.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 border border-slate-200/80 dark:border-slate-800 text-center space-y-4 shadow-sm">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center text-2xl border border-teal-200/70 dark:border-teal-800">
                  <FaMapMarkerAlt aria-hidden="true" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {searchQuery ? 'No matching cities or localities' : 'No completed city recycling records yet'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    City and locality standings populate automatically from completed doorstep pickups across Tamil Nadu.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/challenges"
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition inline-flex items-center gap-2"
                  >
                    <FaUsers aria-hidden="true" />
                    <span>Explore Community Challenges</span>
                  </Link>
                  <Link
                    to="/schedule-pickup"
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition"
                  >
                    Schedule a Pickup
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredLocalities.map((loc) => (
                  <div key={loc.city || loc.rank} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`w-9 h-9 rounded-xl text-xs font-black flex items-center justify-center ${
                        loc.rank === 1 ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        #{loc.rank}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                        {loc.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-black text-slate-900 dark:text-white text-base">{loc.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                        {loc.activeCitizens} Active {loc.activeCitizens === 1 ? 'Citizen' : 'Citizens'}
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 space-y-2 text-xs">
                      <div className="flex justify-between font-bold">
                        <span className="text-slate-500 dark:text-slate-400">Verified Waste Diverted:</span>
                        <span className="text-slate-900 dark:text-white font-black">{(loc.totalWasteKg || 0).toLocaleString()} kg</span>
                      </div>
                      <div className="flex justify-between font-bold pt-1 border-t border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400">CO₂ Emissions Avoided:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-black">{loc.co2SavedTons || 0} MT</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: LEAGUES & LIVE MILESTONES */}
        {/* ========================================================= */}
        {activeTab === 'leagues' && (
          <div className="space-y-6">
            {/* 5-Tier League Roadmap */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">EcoReward Circular League Ladder</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Your league updates automatically as your verified EcoPoints grow.</p>
                </div>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                  {myPoints.toLocaleString()} pts earned
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {LEAGUES.map((league) => {
                  const reached = myPoints >= league.minPoints;
                  const isCurrent = leagueInfo.current.name === league.name;
                  return (
                    <div
                      key={league.name}
                      className={`rounded-2xl p-4 border transition ${
                        isCurrent
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20'
                          : reached
                            ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                            : 'bg-slate-50/50 dark:bg-slate-900/40 border-dashed border-slate-200 dark:border-slate-800 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl" aria-hidden="true">{league.badge}</span>
                        {isCurrent ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase">Current</span>
                        ) : reached ? (
                          <FaCheckCircle className="text-emerald-500 text-sm" aria-label="Unlocked" />
                        ) : null}
                      </div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">{league.name}</h4>
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                        {league.minPoints.toLocaleString()}+ pts
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Personal Milestones */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {milestones.map((m) => {
                const unlocked = m.current >= m.target;
                const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
                return (
                  <div
                    key={m.id}
                    className={`rounded-3xl p-6 border transition flex flex-col justify-between gap-4 ${
                      unlocked
                        ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/60 shadow-sm'
                        : 'bg-white/75 dark:bg-slate-900/75 border-dashed border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
                        unlocked
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}>
                        <span aria-hidden="true">{m.icon}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">{m.name}</h4>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                            unlocked
                              ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60'
                              : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800'
                          }`}>
                            {unlocked ? 'Unlocked' : 'In Progress'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{m.desc}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className="text-slate-500 dark:text-slate-400">Progress</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-black">
                          {Math.min(m.current, m.target)} / {m.target} {m.unit}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            unlocked ? 'bg-emerald-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </UserLayout>
  );
};

export default Leaderboard;
