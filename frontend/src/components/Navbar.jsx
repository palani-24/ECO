import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePreferences } from '../context/PreferencesContext';
import { useDistrict } from '../context/DistrictContext';
import MobileQRScannerModal from './MobileQRScannerModal';
import DesktopCommandPalette from './DesktopCommandPalette';
import PreferencesMenu from './PreferencesMenu';
import { triggerHaptic, requestPushPermission } from '../utils/mobileNative';
import { 
  FaSun, FaMoon, FaBars, FaTimes, FaCoins, FaSignOutAlt, 
  FaSearch, FaBell, FaCogs, FaLeaf, FaQrcode,
  FaMapMarkerAlt, FaCalendarAlt, FaClipboardList, FaStore, FaTrophy, FaBuilding, 
  FaExclamationTriangle, FaTruck, FaChartLine, FaUser, FaComments
} from 'react-icons/fa';
import { getAvatarUrl, handleAvatarError } from '../utils/avatar';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const { isDark, toggleTheme } = usePreferences();
  const { currentDistrict, openDistrictModal } = useDistrict() || {};
  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  // Close menus on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsOpen(false);
  };

  const getDashboardLink = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'driver') return '/driver';
    if (user.role === 'municipality') return '/municipality/dashboard';
    return '/dashboard';
  };

  const getNavLinks = () => {
    if (!user) return [];
    if (user.role === 'admin') {
      return [
        { path: '/admin', label: 'Dashboard', icon: FaChartLine },
        { path: '/admin/users', label: 'Users', icon: FaUser },
        { path: '/admin/drivers', label: 'Drivers', icon: FaTruck },
        { path: '/admin/pickups', label: 'Pickups', icon: FaClipboardList },
        { path: '/admin/coupons', label: 'Coupons', icon: FaCoins },
        { path: '/admin/support', label: 'Support Desk', icon: FaComments },
        { path: '/admin/settings', label: 'Settings', icon: FaCogs },
      ];
    }
    if (user.role === 'municipality') {
      return [
        { path: '/municipality/dashboard', label: 'Command Center', icon: FaChartLine },
        { path: '/municipality/heatmap', label: 'GIS Heatmap', icon: FaMapMarkerAlt },
        { path: '/municipality/grievances', label: 'Grievances', icon: FaExclamationTriangle },
        { path: '/esg-portal', label: 'ESG Portal', icon: FaBuilding },
        { path: '/leaderboard', label: 'Ward Leaderboard', icon: FaTrophy },
        { path: '/municipality/support', label: 'Support Hub', icon: FaComments },
        { path: '/profile', label: 'Officer Profile', icon: FaUser },
      ];
    }
    if (user.role === 'driver') {
      return [
        { path: '/driver', label: 'Cockpit', icon: FaChartLine },
        { path: '/driver/pickups', label: 'Pickups', icon: FaTruck },
        { path: '/driver/gate-pass', label: 'Gate Pass', icon: FaQrcode },
        { path: '/driver/battery-telematics', label: 'EV Telematics', icon: FaLeaf },
        { path: '/driver/history', label: 'History', icon: FaClipboardList },
        { path: '/driver/earnings', label: 'Earnings', icon: FaCoins },
        { path: '/driver/support', label: 'SOS Hub', icon: FaComments },
        { path: '/driver/profile', label: 'Profile', icon: FaUser },
      ];
    }
    // Citizen
    return [
      { path: '/dashboard', label: 'Dashboard', icon: FaChartLine },
      { path: '/schedule-pickup', label: 'Book Pickup', icon: FaCalendarAlt },
      { path: '/my-pickups', label: 'My Pickups', icon: FaClipboardList },
      { path: '/redeem', label: 'Wallet & UPI', icon: FaCoins },
      { path: '/store', label: 'Eco-Store', icon: FaStore },
      { path: '/report-dump', label: 'Report Dump', icon: FaExclamationTriangle },
      { path: '/leaderboard', label: 'Leaderboard', icon: FaTrophy },
      { path: '/esg-portal', label: 'ESG Portal', icon: FaBuilding },
      { path: '/support', label: 'Helpdesk', icon: FaComments },
      { path: '/profile', label: 'Profile', icon: FaUser },
    ];
  };

  // Determine if current page is the public Landing page
  const isLandingPage = location.pathname === '/' || location.pathname === '/landing';

  return (
    <>
      <nav
        className={`sticky top-0 z-50 ${
          isLandingPage 
            ? 'bg-[#F5F7F1]/85 dark:bg-[#06130D]/85 backdrop-blur-2xl border-b border-[#DDE7DD] dark:border-[#1A3227] text-[#0B2A1E] dark:text-[#F3F8F2]' 
            : 'bg-[#0B2A1E] text-[#F3F8F2] shadow-[0_18px_40px_-30px_rgba(11,42,30,0.9)] border-b border-white/10'
        } transition-colors duration-300`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="w-full px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            
            {/* Logo */}
            <Link 
              to={user ? getDashboardLink() : '/'} 
              className="flex items-center space-x-2.5 flex-shrink-0 group" 
              onClick={() => setIsOpen(false)}
            >
              <div className={`h-9 w-9 rounded-xl flex items-center justify-center text-lg shadow-sm ${
                isLandingPage ? 'bg-[#0B2A1E] text-[#D7F27C]' : 'bg-[#D7F27C] text-[#0B2A1E]'
              }`}>
                <FaLeaf className="transform -rotate-12" />
              </div>
              <div className="flex flex-col">
                <span className={`font-display text-[13px] font-bold tracking-tight leading-none ${isLandingPage ? 'text-[#0B2A1E] dark:text-[#F3F8F2]' : 'text-[#F3F8F2]'}`}>
                  EcoReward
                </span>
                <span className={`text-[9px] leading-none mt-1 ${isLandingPage ? 'text-[#5B6B62] dark:text-[#9FB3A6]' : 'text-[#AFC8B9]'}`}>
                  Recycle today, reward tomorrow
                </span>
              </div>
            </Link>

            {/* LANDING PAGE NAVIGATION */}
            {isLandingPage ? (
              <>
                <div className="hidden md:flex items-center gap-1 text-xs font-bold">
                  {[
                    { label: 'Home', href: '/', type: 'route' },
                    { label: 'About', href: '#about', type: 'hash' },
                    { label: 'Features', href: '#features', type: 'hash' },
                    { label: 'How It Works', href: '#how-it-works', type: 'hash' },
                    { label: 'Contact', href: '#contact', type: 'hash' },
                  ].map((item) => item.type === 'route' ? (
                    <Link key={item.label} to={item.href} className="px-3.5 py-2 rounded-full text-[#42554A] dark:text-[#C6D9CD] hover:text-[#0B2A1E] dark:hover:text-[#D7F27C] hover:bg-[#0B2A1E]/5 transition-colors">{item.label}</Link>
                  ) : (
                    <a key={item.label} href={item.href} className="px-3.5 py-2 rounded-full text-[#42554A] dark:text-[#C6D9CD] hover:text-[#0B2A1E] dark:hover:text-[#D7F27C] hover:bg-[#0B2A1E]/5 transition-colors">{item.label}</a>
                  ))}
                </div>

                <div className="hidden md:flex items-center space-x-3">
                  <button 
                    onClick={toggleTheme}
                    className="touch-target p-2 rounded-xl bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition"
                    aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                    title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
                  >
                    {isDark ? <FaSun className="h-4 w-4 text-amber-400" /> : <FaMoon className="h-4 w-4 text-slate-700" />}
                  </button>
                  <PreferencesMenu tone="light" />

                  {user ? (
                    <Link 
                      to={getDashboardLink()} 
                      className="px-5 py-2.5 rounded-full bg-[#0B2A1E] text-[#F3F8F2] font-semibold text-xs hover:bg-[#143B2C] transition-colors"
                    >
                      Dashboard
                    </Link>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Link to="/login" className="px-3.5 py-2 rounded-full text-[#42554A] dark:text-[#C6D9CD] hover:text-[#0B2A1E] dark:hover:text-[#D7F27C] transition-colors">
                        Login
                      </Link>
                      <Link 
                        to="/signup" 
                        className="px-5 py-2.5 rounded-full bg-[#0B2A1E] text-[#F3F8F2] hover:bg-[#143B2C] transition-colors"
                      >
                        Sign Up
                      </Link>
                    </div>
                  )}
                </div>
              </>
            ) : (
              
              /* DASHBOARD HEADER LAYOUT */
              <div className="flex-1 flex items-center justify-between ml-3 sm:ml-6 min-w-0">
                
                {/* Desktop Search Bar (Mobile Pill Style) */}
                <div 
                  onClick={() => setShowCommandPalette(true)}
                  className="hidden sm:relative sm:block w-64 md:w-80 lg:w-96 cursor-pointer group"
                >
                  <FaSearch className="absolute left-3.5 top-2.5 text-[#D7F27C] text-xs transition-colors" />
                  <input
                    type="text"
                    readOnly
                    onClick={() => setShowCommandPalette(true)}
                    placeholder="Search scrap rates, pickups, tools... (Ctrl + K)"
                    aria-label="Open search and command palette"
                    className="w-full pl-9 pr-4 py-2 bg-white/[0.08] text-[#F3F8F2] rounded-full text-xs font-medium placeholder-[#8FA99A] focus:outline-none focus:bg-white/[0.12] transition-colors border border-white/15 cursor-pointer"
                  />
                </div>

                {/* Header Right Action Controls */}
                <div className="flex items-center space-x-2 sm:space-x-2.5 ml-auto">
                  
                  {/* Location Selector Pill */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      if (openDistrictModal) openDistrictModal();
                    }}
                    className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-white/[0.08] hover:bg-white/[0.14] text-[#F3F8F2] rounded-full border border-white/15 text-xs font-medium cursor-pointer active:scale-95 transition-colors"
                    title="Select Location (38 Districts)"
                  >
                    <FaMapMarkerAlt className="text-[#D7F27C] text-xs shrink-0" />
                    <span className="truncate">{currentDistrict?.name || 'Coimbatore'}</span>
                    <span className="text-[10px] text-[#AFC8B9]">⌵</span>
                  </button>

                  {/* EcoPoints Balance Pill (Mobile Theme Matching) */}
                  {user && (
                    <button
                      type="button"
                      onClick={() => navigate('/redeem')}
                      className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 bg-[#D7F27C] hover:bg-[#E4F898] text-[#0B2A1E] rounded-full text-xs font-bold cursor-pointer active:scale-95 transition-colors"
                      title="EcoPoints Wallet"
                    >
                      <FaCoins className="text-[#0B2A1E] text-xs shrink-0" />
                      <span>{user?.points || 0} pts</span>
                    </button>
                  )}

                  {/* Sun / Moon Theme Toggle Button */}
                  <button 
                    onClick={toggleTheme}
                    className="touch-target p-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-[#F3F8F2] transition-colors cursor-pointer"
                    aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                    title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
                  >
                    {isDark ? (
                      <FaSun className="h-3.5 w-3.5 text-[#D7F27C]" />
                    ) : (
                      <FaMoon className="h-3.5 w-3.5 text-[#F3F8F2]" />
                    )}
                  </button>

                  <PreferencesMenu />

                  {/* Notifications Bell with Red Badge "3" */}
                  {user && (
                    <button 
                      onClick={() => {
                        triggerHaptic(30);
                        requestPushPermission(addToast);
                      }}
                      className="touch-target p-2 bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-[#F3F8F2] rounded-full text-xs relative transition-colors cursor-pointer"
                      aria-label="Enable or manage notifications"
                      title="Notifications"
                    >
                      <FaBell className="h-3.5 w-3.5 text-[#F3F8F2]" aria-hidden="true" />
                    </button>
                  )}

                  {/* User Profile Pill matching mobile styling */}
                  {user && (
                    <button 
                      type="button"
                      onClick={() => setIsOpen(prev => !prev)}
                      className="touch-target flex items-center space-x-2 px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-[#F3F8F2] transition-colors cursor-pointer"
                      aria-label="Toggle portal navigation menu"
                      aria-expanded={isOpen}
                      aria-controls="desktop-portal-menu"
                      title="Toggle Portal Navigation Menu"
                    >
                      <div className="h-6 w-6 rounded-full bg-[#D7F27C] text-[#0B2A1E] flex items-center justify-center text-xs font-bold">
                        <FaLeaf className="h-3 w-3" />
                      </div>
                      <div className="hidden lg:flex flex-col text-left">
                        <span className="font-semibold text-[#F3F8F2] text-xs leading-none">
                          {user?.name?.replace(/\s*\([^)]*\)/g, '') || user?.name || 'Palani'}
                        </span>
                        <span className="text-[9px] text-[#AFC8B9] leading-none mt-0.5 capitalize">
                          {user?.role || 'Citizen'} account
                        </span>
                      </div>
                      <span className="text-[10px] text-[#AFC8B9]">⌵</span>
                    </button>
                  )}

                  {/* Mobile Search Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowMobileSearch(prev => !prev)}
                    className="touch-target sm:hidden p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-[#F3F8F2] transition-colors cursor-pointer active:scale-95"
                    aria-label={showMobileSearch ? 'Hide search' : 'Show search'}
                    aria-expanded={showMobileSearch}
                    aria-controls="mobile-navbar-search"
                    title="Search"
                  >
                    <FaSearch className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {/* Menu Hamburger Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      setIsOpen(prev => !prev);
                    }}
                    className="touch-target p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-[#F3F8F2] transition-colors cursor-pointer active:scale-95"
                    aria-label="Toggle portal menu list"
                    aria-expanded={isOpen}
                    aria-controls="desktop-portal-menu"
                    title="Menu List"
                  >
                    {isOpen ? <FaTimes className="h-4 w-4" /> : <FaBars className="h-4 w-4" />}
                  </button>

                </div>
              </div>
            )}

          </div>

          {/* AUTHENTICATED PORTAL DROP-DOWN / SLIDE-DOWN DRAWER MENU */}
          {!isLandingPage && user && isOpen && (
            <div id="desktop-portal-menu" className="py-4 px-3 sm:px-6 border-t border-white/10 bg-[#0B2A1E] shadow-[0_30px_50px_-30px_rgba(0,0,0,0.55)] animate-fadeIn">
              <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-start justify-between gap-4">
                
                {/* User Info Strip */}
                <div className="p-3.5 bg-white/[0.06] rounded-2xl border border-white/10 flex items-center justify-between gap-3 shrink-0 md:w-72">
                  <div className="flex items-center space-x-3">
                    <img 
                      src={getAvatarUrl(user, user?.name)} 
                      onError={(e) => handleAvatarError(e, user?.name)}
                      alt="Avatar" 
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-[#D7F27C]/50"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-[#F3F8F2] truncate">
                        {user?.name || 'Eco Member'}
                      </h4>
                      <span className="text-[10px] text-[#AFC8B9] font-medium capitalize block">
                        {user.role} portal
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 bg-[#D7F27C] text-[#0B2A1E] text-[10px] font-bold rounded-full shrink-0">
                    {user.points || 0} pts
                  </span>
                </div>

                {/* Grid of Navigation Links */}
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {getNavLinks().map((link, idx) => {
                    const Icon = link.icon;
                    const isActive = location.pathname === link.path;
                    return (
                      <Link
                        key={idx}
                        to={link.path}
                        onClick={() => setIsOpen(false)}
                        className={`p-2.5 rounded-xl border flex items-center space-x-2 text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#D7F27C] text-[#0B2A1E] border-[#D7F27C]'
                            : 'bg-white/[0.05] hover:bg-white/[0.12] text-[#E6F0EA] border-white/10'
                        }`}
                      >
                        <Icon className={`text-sm shrink-0 ${isActive ? 'text-[#0B2A1E]' : 'text-[#D7F27C]'}`} />
                        <span className="truncate">{link.label}</span>
                      </Link>
                    );
                  })}
                </div>

                {/* Logout Button */}
                <div className="shrink-0 pt-2 md:pt-0">
                  <button
                    onClick={handleLogout}
                    className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 font-semibold text-xs border border-rose-400/25 flex items-center justify-center space-x-2 cursor-pointer active:scale-95 transition-colors"
                  >
                    <FaSignOutAlt className="text-xs" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MOBILE LANDING PAGE SLIDE-DOWN DRAWER MENU */}
          {isLandingPage && isOpen && (
            <div className="md:hidden py-4 border-t border-[#DDE7DD] dark:border-[#1A3227] space-y-3 px-2 bg-[#F5F7F1] dark:bg-[#0A1F16] animate-fadeIn">
              <div className="flex flex-col space-y-2 text-sm font-extrabold">
                <Link 
                  to="/" 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  Home
                </Link>
                <a 
                  href="#about" 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  About
                </a>
                <a 
                  href="#features" 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  Features
                </a>
                <a 
                  href="#how-it-works" 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  How It Works
                </a>
                <a 
                  href="#contact" 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  Contact
                </a>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <button 
                  onClick={() => toggleTheme()}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center space-x-2"
                >
                  {isDark ? <FaSun className="text-amber-400 h-4 w-4" /> : <FaMoon className="text-slate-700 h-4 w-4" />}
                  <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
                </button>

                {user ? (
                  <Link 
                    to={getDashboardLink()}
                    onClick={() => setIsOpen(false)}
                    className="flex-1 py-2 px-3 rounded-full bg-[#0B2A1E] text-[#F3F8F2] dark:bg-[#D7F27C] dark:text-[#0B2A1E] text-center font-semibold text-xs"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <div className="flex items-center space-x-2 flex-1">
                    <Link 
                      to="/login"
                      onClick={() => setIsOpen(false)}
                      className="flex-1 py-2 text-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs"
                    >
                      Login
                    </Link>
                    <Link 
                      to="/signup"
                      onClick={() => setIsOpen(false)}
                      className="flex-1 py-2 text-center rounded-full bg-[#0B2A1E] text-[#F3F8F2] dark:bg-[#D7F27C] dark:text-[#0B2A1E] font-semibold text-xs"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Expandable Mobile Search Bar */}
          {!isLandingPage && showMobileSearch && (
            <div id="mobile-navbar-search" className="sm:hidden px-2 pb-3 pt-2 border-t border-white/10 animate-fadeIn">
              <div className="relative">
                <FaSearch className="absolute left-3 top-3 text-[#D7F27C] text-xs" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search catalog, pickups, orders..."
                  aria-label="Search catalog, pickups and orders"
                  className="w-full pl-9 pr-3 py-2 bg-white/[0.08] rounded-full text-xs font-medium text-[#F3F8F2] placeholder-[#8FA99A] focus:outline-none focus:ring-1 focus:ring-[#D7F27C]/60 border border-white/15"
                />
              </div>
            </div>
          )}

        </div>
      </nav>

      {/* Mobile Camera QR Scanner Modal */}
      <MobileQRScannerModal
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={(data) => {
          addToast(`📷 QR Code Scanned: ${data.code} (${data.location})`, 'success', 'QR Verified');
        }}
      />

      {/* Desktop Command Palette (Ctrl + K) */}
      <DesktopCommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />
    </>
  );
};

export default Navbar;
