import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FaCalendarAlt, FaHistory, FaUser, FaSignOutAlt, 
  FaClipboardList, FaChartLine, FaTruck, FaUsers, FaCogs, FaTicketAlt,
  FaCoins, FaTrophy, FaComments, 
  FaStore, FaBars, FaTimes, FaEllipsisH, FaBuilding,
  FaMapPin, FaExclamationTriangle, FaCamera, FaGraduationCap, FaLeaf
} from 'react-icons/fa';
import { getAvatarUrl, handleAvatarError } from '../utils/avatar';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setIsMobileDrawerOpen(false);
  }, [location.pathname, location.search]);

  // Global listener for navbar hamburger icon toggle
  useEffect(() => {
    const handleToggle = () => setIsMobileDrawerOpen(prev => !prev);
    window.addEventListener('toggle-mobile-menu', handleToggle);
    return () => window.removeEventListener('toggle-mobile-menu', handleToggle);
  }, []);

  const handleLogout = () => {
    setIsMobileDrawerOpen(false);
    logout();
    navigate('/');
  };

  if (!user) return null;

  const customerLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: FaChartLine },
    { path: '/schedule-pickup', label: 'Book a Pickup', icon: FaCalendarAlt, badge: 'FAST' },
    { path: '/my-pickups?track=live', label: 'Live Tracking', icon: FaMapPin, badge: 'LIVE' },
    { path: '/my-pickups', label: 'My Pickups & History', icon: FaClipboardList },
    { path: '/redeem', label: 'Wallet & Points', icon: FaCoins },
    { path: '/store', label: 'Eco-Store', icon: FaStore, badge: 'NEW' },
    { path: '/dashboard?action=scanner', label: 'Waste Scanner', icon: FaCamera, badge: 'AI' },
    { path: '/report-dump', label: 'Report Roadside Dump', icon: FaExclamationTriangle, badge: 'ALERT' },
    { path: '/challenges', label: 'Challenges & Leaderboard', icon: FaTrophy },
    { path: '/support', label: 'Eco Education', icon: FaGraduationCap, badge: 'LEARN' },
    { path: '/community', label: 'Community', icon: FaUsers },
    { path: '/esg-portal', label: 'Carbon Footprint', icon: FaLeaf, badge: 'TRACK' },
    { path: '/profile', label: 'Settings', icon: FaCogs },
  ];

  const driverLinks = [
    { path: '/driver', label: 'Dashboard', icon: FaChartLine },
    { path: '/driver/pickups', label: 'Assigned Pickups', icon: FaTruck },
    { path: '/driver/gate-pass', label: 'Hub Gate Pass', icon: FaTicketAlt, badge: 'QR' },
    { path: '/driver/battery-telematics', label: 'EV & Telematics', icon: FaLeaf },
    { path: '/driver/history', label: 'Pickup History', icon: FaHistory },
    { path: '/driver/earnings', label: 'Earnings & Incentives', icon: FaCoins },
    { path: '/driver/support', label: 'Dispatch & SOS Hub', icon: FaComments, badge: 'SOS' },
    { path: '/driver/profile', label: 'Profile', icon: FaUser },
  ];

  const adminLinks = [
    { path: '/admin', label: 'Dashboard', icon: FaChartLine },
    { path: '/admin/users', label: 'Users', icon: FaUsers },
    { path: '/admin/drivers', label: 'Drivers', icon: FaTruck },
    { path: '/admin/pickups', label: 'Pickups', icon: FaClipboardList },
    { path: '/admin/support', label: 'Support Desk', icon: FaComments, badge: '3' },
    { path: '/admin/coupons', label: 'Coupons', icon: FaTicketAlt },
    { path: '/admin/settings', label: 'Settings', icon: FaCogs },
  ];

  const municipalityLinks = [
    { path: '/municipality/dashboard', label: 'Command Center', icon: FaChartLine },
    { path: '/municipality/heatmap', label: 'GIS Heatmap', icon: FaMapPin, badge: 'LIVE' },
    { path: '/municipality/grievances', label: 'Citizen Grievances', icon: FaExclamationTriangle, badge: 'ALERT' },
    { path: '/municipality/support', label: 'Command & Support Hub', icon: FaComments, badge: 'DESK' },
    { path: '/esg-portal', label: 'ESG Audit Portal', icon: FaBuilding, badge: 'ISO' },
    { path: '/leaderboard', label: 'Ward Leaderboard', icon: FaTrophy },
    { path: '/profile', label: 'Officer Profile', icon: FaUser },
  ];

  const getLinks = () => {
    if (user.role === 'admin') return adminLinks;
    if (user.role === 'municipality') return municipalityLinks;
    if (user.role === 'driver') return driverLinks;
    return customerLinks;
  };

  const links = getLinks();

  // Primary 4 shortcuts for the Mobile Bottom Bar per role
  const getMobileBottomItems = () => {
    if (user.role === 'admin') {
      return [
        { path: '/admin', label: 'Overview', icon: FaChartLine },
        { path: '/admin/users', label: 'Users', icon: FaUsers },
        { path: '/admin/drivers', label: 'Drivers', icon: FaTruck },
        { path: '/admin/pickups', label: 'Pickups', icon: FaClipboardList },
      ];
    }
    if (user.role === 'municipality') {
      return [
        { path: '/municipality/dashboard', label: 'Command', icon: FaChartLine },
        { path: '/municipality/heatmap', label: 'Heatmap', icon: FaMapPin },
        { path: '/municipality/grievances', label: 'Grievance', icon: FaExclamationTriangle },
        { path: '/esg-portal', label: 'Audit', icon: FaBuilding },
      ];
    }
    if (user.role === 'driver') {
      return [
        { path: '/driver', label: 'Cockpit', icon: FaChartLine },
        { path: '/driver/pickups', label: 'Pickups', icon: FaTruck },
        { path: '/driver/gate-pass', label: 'Gate Pass', icon: FaTicketAlt },
        { path: '/driver/earnings', label: 'Earnings', icon: FaCoins },
      ];
    }
    // Default Customer
    return [
      { path: '/dashboard', label: 'Home', icon: FaChartLine },
      { path: '/schedule-pickup', label: 'Book Pickup', icon: FaCalendarAlt },
      { path: '/my-pickups', label: 'My Pickups', icon: FaClipboardList },
      { path: '/redeem', label: 'Wallet', icon: FaCoins },
    ];
  };

  const mobileBottomItems = getMobileBottomItems();

  // Robust Active Link Checker handling query params and clean root routes
  const isLinkActive = (linkPath) => {
    const currentPath = location.pathname;
    if (linkPath.includes('?')) {
      return (currentPath + location.search) === linkPath;
    }
    if (['/dashboard', '/driver', '/admin', '/municipality/dashboard'].includes(linkPath)) {
      return currentPath === linkPath;
    }
    return currentPath === linkPath || currentPath.startsWith(linkPath + '/');
  };

  const isDriver = user.role === 'driver';
  const isAdmin = user.role === 'admin';
  const isMunicipality = user.role === 'municipality';
  const displayName = user?.name?.replace(/\s*\([^)]*\)/g, '') || (isDriver ? 'Palani Driver' : 'Palani');
  const roleLabel = isDriver ? 'EV Fleet Pilot' : isAdmin ? 'System Admin' : isMunicipality ? 'Ward Officer' : 'Eco Guardian';
  const tierLabel = isDriver ? 'Tier 1 EV Pilot' : isAdmin ? 'Clearance Level 5' : isMunicipality ? 'Zone Commander' : 'Level 6 Citizen';
  const tierMeta = isDriver ? '98% On-Time' : isAdmin ? 'Online' : isMunicipality ? 'Ward 12' : '777 to Level 7';
  const pointsLabel = isDriver ? '★ 4.9' : isAdmin ? 'ROOT' : isMunicipality ? 'GOV' : `${user?.points ?? 2634} pts`;

  return (
    <>
      {/* Desktop Sidebar — refreshed EcoReward shell */}
      <aside className="flex h-[calc(100vh-6.25rem)] w-full select-none flex-col justify-between rounded-[28px] border border-[#DDE7DD] bg-white/90 p-3.5 text-[#10231B] shadow-[0_24px_60px_-40px_rgba(11,42,30,0.45)] backdrop-blur-xl transition-colors dark:border-[#1A3227] dark:bg-[#0C1F17]/90 dark:text-[#F3F8F2]">
        
        {/* Profile Brand Card */}
        <div className="relative shrink-0 overflow-hidden rounded-[22px] bg-[#0B2A1E] p-3.5 text-[#F3F8F2]">
          <div className="brand-grid" aria-hidden="true" />
          <div className="relative z-10 flex items-center gap-2.5">
            <div className="relative shrink-0">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[14px] bg-[#D7F27C] text-sm font-bold text-[#0B2A1E]">
                {user?.profileImage && !user.profileImage.includes('dicebear') ? (
                  <img 
                    src={getAvatarUrl(user, user?.name)} 
                    onError={(e) => handleAvatarError(e, user?.name)}
                    alt={user?.name || 'User'} 
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{(user?.name || (isDriver ? 'Driver' : 'User')).charAt(0).toUpperCase()}</span>
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#D7F27C] ring-2 ring-[#0B2A1E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0B2A1E]" />
              </span>
            </div>
            
            <div className="min-w-0 flex-1">
              <h4 className="truncate text-xs font-semibold leading-tight text-[#F3F8F2]" title={user?.name}>
                {displayName}
              </h4>
              <span className="flex items-center gap-1 pt-1 text-[10px] font-medium text-[#D7F27C]">
                {isDriver ? <FaTruck className="h-2.5 w-2.5 shrink-0" /> : <FaLeaf className="h-2.5 w-2.5 shrink-0" />}
                <span>{roleLabel}</span>
              </span>
            </div>

            <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-semibold text-[#D7F27C]">
              {pointsLabel}
            </span>
          </div>

          {/* Tier Progress Strip */}
          <div className="relative z-10 mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="flex items-center gap-1.5 font-medium text-[#C6D9CD]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D7F27C]" />
                {tierLabel}
              </span>
              <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[9px] font-semibold text-[#AFC8B9]">
                {tierMeta}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div 
                className="h-full rounded-full bg-[#D7F27C] transition-all duration-500" 
                style={{ width: isDriver ? '92%' : '78%' }}
              />
            </div>
          </div>
        </div>

        {/* Middle Scrollable Section */}
        <div className="my-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-[#DDE7DD]">
          <span className="mb-2 block px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A9A90]">
            Navigation
          </span>
          {links.map((link, idx) => {
            const Icon = link.icon;
            const active = isLinkActive(link.path);
            return (
              <NavLink
                key={idx}
                to={link.path}
                end={link.path.indexOf('?') === -1}
                className={
                  `group flex cursor-pointer items-center justify-between rounded-[14px] px-3 py-2 text-[13px] transition-colors duration-200 ${
                    active
                      ? 'bg-[#0B2A1E] font-semibold text-[#F3F8F2] dark:bg-[#D7F27C] dark:text-[#0B2A1E]'
                      : 'font-medium text-[#5B6B62] hover:bg-[#0B2A1E]/[0.05] hover:text-[#0B2A1E] dark:text-[#AFC8B9] dark:hover:bg-white/[0.06] dark:hover:text-[#F3F8F2]'
                  }`
                }
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    active 
                      ? 'bg-[#D7F27C] text-[#0B2A1E] dark:bg-[#0B2A1E] dark:text-[#D7F27C]' 
                      : 'bg-[#F1F5EE] text-[#5B6B62] group-hover:bg-[#DDE7DD] group-hover:text-[#0B2A1E] dark:bg-white/[0.06] dark:text-[#AFC8B9]'
                  }`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate tracking-tight">{link.label}</span>
                </div>
                {link.badge && (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                    active 
                      ? 'bg-[#0B2A1E] text-[#D7F27C] dark:bg-[#0B2A1E]' 
                      : link.badge === 'LIVE' || link.badge === 'ALERT'
                      ? 'border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                      : 'border border-[#0D7A52]/15 bg-[#0D7A52]/10 text-[#0D7A52] dark:border-[#D7F27C]/20 dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]'
                  }`}>
                    {link.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          {/* Role-aware mini summary card */}
          {isDriver ? (
            <div className="mt-3 space-y-2 rounded-[18px] border border-[#DDE7DD] bg-[#F7F9F4] p-3 dark:border-[#1A3227] dark:bg-white/[0.04]">
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5 font-semibold text-[#0B2A1E] dark:text-[#F3F8F2]">
                  <FaTruck className="h-3 w-3 text-[#0D7A52] dark:text-[#D7F27C]" />
                  <span>Fleet Telematics</span>
                </div>
                <span className="rounded-full bg-[#0D7A52]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#0D7A52] dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]">
                  Online
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-center">
                <div className="rounded-xl border border-[#DDE7DD] bg-white p-2 dark:border-[#1A3227] dark:bg-[#0C1F17]">
                  <div className="text-xs font-bold text-[#0B2A1E] dark:text-[#F3F8F2]">18 Done</div>
                  <div className="text-[9px] font-medium text-[#5B6B62] dark:text-[#9FB3A6]">Pickups Today</div>
                </div>
                <div className="rounded-xl border border-[#DDE7DD] bg-white p-2 dark:border-[#1A3227] dark:bg-[#0C1F17]">
                  <div className="text-xs font-bold text-[#0D7A52] dark:text-[#D7F27C]">88% Batt</div>
                  <div className="text-[9px] font-medium text-[#5B6B62] dark:text-[#9FB3A6]">EV Range 48km</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3 space-y-2 rounded-[18px] border border-[#DDE7DD] bg-[#F7F9F4] p-3 dark:border-[#1A3227] dark:bg-white/[0.04]">
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5 font-semibold text-[#0B2A1E] dark:text-[#F3F8F2]">
                  <FaLeaf className="h-3 w-3 text-[#0D7A52] dark:text-[#D7F27C]" />
                  <span>Eco Impact</span>
                </div>
                <span className="rounded-full bg-[#0D7A52]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#0D7A52] dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]">
                  Verified
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-center">
                <div className="rounded-xl border border-[#DDE7DD] bg-white p-2 dark:border-[#1A3227] dark:bg-[#0C1F17]">
                  <div className="text-xs font-bold text-[#0B2A1E] dark:text-[#F3F8F2]">333.6 kg</div>
                  <div className="text-[9px] font-medium text-[#5B6B62] dark:text-[#9FB3A6]">Recycled</div>
                </div>
                <div className="rounded-xl border border-[#DDE7DD] bg-white p-2 dark:border-[#1A3227] dark:bg-[#0C1F17]">
                  <div className="text-xs font-bold text-[#0D7A52] dark:text-[#D7F27C]">500.4 kg</div>
                  <div className="text-[9px] font-medium text-[#5B6B62] dark:text-[#9FB3A6]">CO₂ Saved</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom status & logout */}
        <div className="shrink-0 space-y-2 border-t border-[#DDE7DD] pt-2.5 dark:border-[#1A3227]">
          <div className="flex items-center justify-between px-1 text-[10px] font-medium text-[#5B6B62] dark:text-[#9FB3A6]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#0D7A52] dark:bg-[#D7F27C]" />
              <span className="font-semibold text-[#0B2A1E] dark:text-[#F3F8F2]">Live Eco Grid</span>
            </span>
            <span>Net positive</span>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#DDE7DD] bg-white px-3 py-2 text-xs font-semibold text-[#5B6B62] transition-colors hover:border-[#0D7A52]/30 hover:text-[#0B2A1E] active:scale-[0.98] dark:border-[#1A3227] dark:bg-white/[0.04] dark:text-[#AFC8B9] dark:hover:text-[#F3F8F2]"
          >
            <FaSignOutAlt className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {isMobileDrawerOpen && (
        <div 
          onClick={() => setIsMobileDrawerOpen(false)}
          className="md:hidden fixed inset-0 z-[100] bg-[#06130D]/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-y-0 left-0 flex h-full w-[85%] max-w-xs flex-col justify-between space-y-4 border-r border-[#DDE7DD] bg-[#F5F7F1] p-5 text-[#10231B] shadow-2xl animate-in slide-in-from-left duration-300 dark:border-[#1A3227] dark:bg-[#0A1F16] dark:text-[#F3F8F2]"
          >
            
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#DDE7DD] pb-3 dark:border-[#1A3227]">
              <div className="flex items-center space-x-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0B2A1E] text-[#D7F27C]">
                  <FaLeaf className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="block font-display text-sm font-bold leading-tight text-[#0B2A1E] dark:text-[#F3F8F2]">
                    EcoReward
                  </span>
                  <span className="text-[10px] font-medium capitalize text-[#0D7A52] dark:text-[#D7F27C]">
                    {user.role} navigation
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsMobileDrawerOpen(false)}
                className="rounded-xl bg-white p-2.5 text-[#5B6B62] border border-[#DDE7DD] transition-colors hover:text-[#0B2A1E] dark:border-[#1A3227] dark:bg-white/[0.06] dark:text-[#AFC8B9]"
                aria-label="Close navigation menu"
              >
                <FaTimes className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile User Profile Quick Card */}
            <div className="flex items-center space-x-3 rounded-[18px] border border-[#DDE7DD] bg-white p-3.5 dark:border-[#1A3227] dark:bg-[#0C1F17]">
              <img 
                src={getAvatarUrl(user, user?.name)} 
                onError={(e) => handleAvatarError(e, user?.name)}
                alt={user?.name || 'User'} 
                className="h-11 w-11 rounded-[14px] object-cover bg-[#EEF3EA]"
              />
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-xs font-semibold text-[#0B2A1E] dark:text-[#F3F8F2]">
                  {user?.name || 'User Profile'}
                </h4>
                <span className="flex items-center gap-1 pt-0.5 text-[10px] font-medium capitalize text-[#5B6B62] dark:text-[#AFC8B9]">
                  <FaLeaf className="h-2.5 w-2.5 text-[#0D7A52] dark:text-[#D7F27C]" />
                  <span>{user.role} member</span>
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-[#D7F27C] px-2.5 py-1 text-[10px] font-bold text-[#0B2A1E]">
                {user.points || 0} pts
              </span>
            </div>

            {/* Quick Action Shortcuts for Customers on Mobile */}
            {user.role !== 'driver' && user.role !== 'admin' && user.role !== 'municipality' && (
              <div className="grid grid-cols-2 gap-2">
                <NavLink
                  to="/schedule-pickup"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="flex items-center space-x-2 rounded-xl bg-[#0B2A1E] px-2.5 py-2.5 text-xs font-semibold text-[#F3F8F2] transition-colors hover:bg-[#143B2C]"
                >
                  <FaCalendarAlt className="shrink-0 text-xs text-[#D7F27C]" />
                  <span className="truncate">Book Pickup</span>
                </NavLink>
                <NavLink
                  to="/redeem"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="flex items-center space-x-2 rounded-xl border border-[#DDE7DD] bg-white px-2.5 py-2.5 text-xs font-semibold text-[#0B2A1E] transition-colors hover:border-[#0D7A52]/30 dark:border-[#1A3227] dark:bg-white/[0.06] dark:text-[#F3F8F2]"
                >
                  <FaCoins className="shrink-0 text-xs text-[#0D7A52] dark:text-[#D7F27C]" />
                  <span className="truncate">Redeem Cash</span>
                </NavLink>
              </div>
            )}

            {/* Full Scrollable Navigation Links List for Mobile */}
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
              <span className="mb-1 block px-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8A9A90]">
                Portal Options
              </span>
              {links.map((link, idx) => {
                const Icon = link.icon;
                const active = isLinkActive(link.path);
                return (
                  <NavLink
                    key={idx}
                    to={link.path}
                    onClick={() => setIsMobileDrawerOpen(false)}
                    end={link.path.indexOf('?') === -1}
                    className={
                      `flex items-center justify-between rounded-[14px] px-3.5 py-2.5 text-xs transition-colors ${
                        active
                          ? 'bg-[#0B2A1E] font-semibold text-[#F3F8F2]'
                          : 'font-medium text-[#42554A] hover:bg-[#0B2A1E]/[0.05] dark:text-[#C6D9CD] dark:hover:bg-white/[0.06]'
                      }`
                    }
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`rounded-xl p-1.5 ${active ? 'bg-[#D7F27C] text-[#0B2A1E]' : 'bg-white text-[#5B6B62] border border-[#DDE7DD] dark:border-[#1A3227] dark:bg-white/[0.06] dark:text-[#AFC8B9]'}`}>
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                      </div>
                      <span>{link.label}</span>
                    </div>
                    {link.badge && (
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                        active ? 'bg-white/15 text-[#D7F27C]' : 'bg-[#0D7A52]/10 text-[#0D7A52] dark:bg-[#D7F27C]/10 dark:text-[#D7F27C]'
                      }`}>
                        {link.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>

            {/* Mobile Footer Logout */}
            <div className="border-t border-[#DDE7DD] pt-3 dark:border-[#1A3227]">
              <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#DDE7DD] bg-white px-4 py-2.5 text-xs font-semibold text-[#5B6B62] transition-colors hover:text-[#0B2A1E] active:scale-[0.98] dark:border-[#1A3227] dark:bg-white/[0.06] dark:text-[#AFC8B9]"
              >
                <FaSignOutAlt className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Mobile Bottom Bar with Menu Toggle */}
      <nav 
        aria-label="Mobile Navigation Bar"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-[#DDE7DD] bg-[#F5F7F1]/95 px-1.5 py-1.5 shadow-[0_-12px_30px_-24px_rgba(11,42,30,0.4)] backdrop-blur-md pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] dark:border-[#1A3227] dark:bg-[#0A1F16]/95"
      >
        {mobileBottomItems.map((link, idx) => {
          const Icon = link.icon;
          const active = isLinkActive(link.path);
          return (
            <NavLink
              key={idx}
              to={link.path}
              end={link.path.indexOf('?') === -1}
              className={
                `flex flex-col items-center justify-center rounded-xl px-2.5 py-1 transition-colors active:scale-95 ${
                  active 
                    ? 'font-semibold text-[#0D7A52] dark:text-[#D7F27C]' 
                    : 'font-medium text-[#5B6B62] hover:text-[#0B2A1E] dark:text-[#9FB3A6] dark:hover:text-[#F3F8F2]'
                }`
              }
            >
              <div className={`rounded-lg p-1 ${active ? 'bg-[#0D7A52]/10 dark:bg-[#D7F27C]/10' : ''}`}>
                <Icon className="h-4 w-4" />
              </div>
              <span className="mt-0.5 text-[10px] tracking-tight">{link.label}</span>
            </NavLink>
          );
        })}

        {/* 5th Button: Open Full Slide-Out Drawer with All Options */}
        <button
          onClick={() => setIsMobileDrawerOpen(true)}
          className={`flex flex-col items-center justify-center rounded-xl px-2.5 py-1 transition-colors active:scale-95 ${
            isMobileDrawerOpen
              ? 'font-semibold text-[#0D7A52] dark:text-[#D7F27C]'
              : 'font-medium text-[#5B6B62] dark:text-[#9FB3A6]'
          }`}
          aria-label="Open Full Navigation Drawer"
        >
          <div className="rounded-lg bg-[#0B2A1E] p-1 text-[#D7F27C]">
            <FaBars className="h-4 w-4" />
          </div>
          <span className="mt-0.5 text-[10px] tracking-tight">All Menu</span>
        </button>
      </nav>
    </>
  );
};

export default Sidebar;
