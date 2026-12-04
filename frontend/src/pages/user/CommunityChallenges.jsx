import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import UserLayout from '../../components/UserLayout';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { FaTrophy, FaUsers, FaClock, FaCheckCircle, FaRecycle, FaArrowRight } from 'react-icons/fa';

const CommunityChallenges = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);

  useEffect(() => {
    fetchChallenges();
  }, []);

  const fetchChallenges = async () => {
    try {
      setLoading(true);
      const res = await api.get('/user/challenges');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setChallenges(res.data.data);
      } else {
        setChallenges([]);
      }
    } catch (err) {
      console.error('Failed to fetch challenges:', err);
      setChallenges([]);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (id) => {
    try {
      setJoiningId(id);
      const res = await api.post(`/user/challenges/${id}/join`);
      if (res.data?.success) {
        addToast('Successfully joined challenge!', 'success');
        await fetchChallenges();
      } else {
        addToast(res.data?.message || 'Already joined.', 'info');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to join challenge.', 'error');
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <UserLayout>
      <div className="space-y-6">
        {/* Page Banner */}
        <section className="bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border border-emerald-400/20">
          <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-60 h-60 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center space-x-2 bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border border-white/20">
                <FaTrophy className="text-amber-300" aria-hidden="true" />
                <span>Community Impact Hub</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight">Neighborhood Eco-Challenges</h1>
              <p className="text-xs md:text-sm text-emerald-50/90 leading-relaxed">
                Team up with citizens across your neighborhood to hit collective recycling targets and earn bonus EcoPoints rewards.
              </p>
            </div>

            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white text-slate-950 hover:bg-emerald-50 font-black text-xs shadow-lg transition shrink-0 self-start md:self-center"
            >
              <FaTrophy className="text-amber-500" aria-hidden="true" />
              <span>View Eco Leaderboard</span>
              <FaArrowRight className="text-[10px]" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Challenges Grid / Loading / Empty State */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-56 rounded-3xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 animate-pulse p-6" />
            ))}
          </div>
        ) : challenges.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-10 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl border border-emerald-200/60 dark:border-emerald-800">
              <FaRecycle aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-lg font-black text-slate-900 dark:text-white">No active community challenges right now</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                New ward-level recycling drives appear here once launched. Meanwhile, keep climbing the citizen leaderboard with verified pickups.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/schedule-pickup"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition"
              >
                Schedule Pickup
              </Link>
              <Link
                to="/leaderboard"
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs transition"
              >
                Open Leaderboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {challenges.map((c) => {
              const targetKg = Math.max(1, Number(c.targetWeight) || 1);
              const currentKg = Math.max(0, Number(c.currentWeight) || 0);
              const progressPct = Math.min(100, Math.round((currentKg / targetKg) * 100));
              const isJoined = Boolean(
                user?._id && Array.isArray(c.participants) && c.participants.some((p) => (p?._id || p) === user._id)
              );

              return (
                <div
                  key={c._id}
                  className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        <span className="text-3xl shrink-0" aria-hidden="true">{c.icon || '🌿'}</span>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">{c.title}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{c.location || 'Tamil Nadu'}</p>
                        </div>
                      </div>
                      <span className="text-xs font-black bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 px-3 py-1.5 rounded-full border border-amber-500/20 shrink-0">
                        +{(c.bonusPoints || 0).toLocaleString()} Bonus Pts
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                      {c.description}
                    </p>

                    {/* Progress Bar */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-500 dark:text-slate-400">Progress Target</span>
                        <span className="text-emerald-600 dark:text-emerald-400">{currentKg}kg / {targetKg}kg ({progressPct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
                        <div
                          className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-700 shadow"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer Meta & Join Button */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 gap-3">
                    <div className="flex items-center space-x-4 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center space-x-1">
                        <FaUsers className="text-emerald-500" aria-hidden="true" />
                        <span>{c.participants?.length || 0} Joined</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <FaClock className="text-amber-500" aria-hidden="true" />
                        <span>Active Drive</span>
                      </span>
                    </div>

                    {isJoined ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-black text-xs border border-emerald-200 dark:border-emerald-800">
                        <FaCheckCircle aria-hidden="true" />
                        <span>Joined</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={joiningId === c._id}
                        onClick={() => handleJoin(c._id)}
                        className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
                      >
                        {joiningId === c._id ? 'Joining...' : 'Join Challenge'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </UserLayout>
  );
};

export default CommunityChallenges;
