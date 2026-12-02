import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBars, FaBell, FaSearch, FaQrcode, FaTimes, FaArrowLeft, FaMapMarkerAlt, FaChevronDown } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useDistrict } from '../context/DistrictContext';
import { triggerHaptic } from '../utils/mobileNative';
import PreferencesMenu from './PreferencesMenu';
import { useDialogA11y } from '../hooks/useDialogA11y';

const MobileCitizenHeader = ({ 
  title, 
  showBack = false, 
  showSearch = false, 
  searchQuery = '', 
  onSearchChange = () => {}, 
  onOpenScanner = () => {},
  onOpenMenu = () => {} 
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentDistrict, openDistrictModal } = useDistrict() || {};
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const notificationDialogRef = useDialogA11y(showNotificationModal, () => setShowNotificationModal(false));

  const isMunicipality = user?.role === 'municipality' || window.location.pathname.startsWith('/municipality');

  return (
    <>
      <header
        className="sticky top-0 z-40 bg-white/95 dark:bg-[#071518]/95 backdrop-blur-md text-slate-800 dark:text-slate-100 border-b-2 border-slate-200/90 dark:border-emerald-500/30 shadow-xs transition-colors duration-300"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="px-3.5 py-2.5 flex items-center justify-between">
          
          {/* Left: Back or Drawer Menu Button */}
          <div className="flex items-center space-x-2">
            {showBack ? (
              <button 
                type="button" 
                onClick={() => {
                  triggerHaptic(20);
                  navigate(-1);
                }}
                className="touch-target p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                aria-label="Go back"
              >
                <FaArrowLeft className="text-base" />
              </button>
            ) : (
              <button 
                type="button" 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerHaptic(20);
                  if (onOpenMenu) onOpenMenu();
                  window.dispatchEvent(new CustomEvent('open-mobile-citizen-drawer'));
                }}
                className="touch-target p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                aria-label="Open menu"
                aria-haspopup="dialog"
              >
                <FaBars className="text-lg" />
              </button>
            )}

            {/* App Title with Logo Sprout */}
            <button
              type="button"
              className="flex min-w-0 items-center space-x-2 text-left"
              onClick={() => navigate(isMunicipality ? '/municipality/dashboard' : '/dashboard')}
              aria-label="Go to dashboard"
            >
              <img 
                src="/app-logo.png" 
                alt="" 
                className="h-7 w-auto object-contain" 
              />
              <span className="truncate text-sm font-black tracking-wider uppercase text-slate-900 dark:text-white">
                {title || (isMunicipality ? `${currentDistrict?.name || 'MUNICIPAL'} COMMAND` : 'ECOREWARD')}
              </span>
            </button>
          </div>

          {/* Right Controls: District Pill + Notification */}
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            {/* Interactive Tamil Nadu District Selector Pill */}
            {currentDistrict && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  if (openDistrictModal) openDistrictModal();
                }}
                className="touch-target flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[10px] font-black cursor-pointer active:scale-95 transition"
                aria-label={`Change district. Current district ${currentDistrict.name}`}
                title="Change Tamil Nadu District (38 Districts)"
              >
                <FaMapMarkerAlt className="text-emerald-600 dark:text-emerald-400 text-[10px] shrink-0" />
                <span className="max-w-[70px] sm:max-w-[100px] truncate">{currentDistrict.name}</span>
                <FaChevronDown className="text-[7px] text-slate-400 shrink-0" />
              </button>
            )}

            <PreferencesMenu tone="light" />

            {/* Notification Bell */}
            <button 
              type="button" 
              onClick={() => {
                triggerHaptic(20);
                setShowNotificationModal(true);
              }}
              className="touch-target relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
              aria-label="Notifications"
            >
              <FaBell className="text-base" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse"></span>
            </button>
          </div>
        </div>

        {/* Optional Search Bar or Title Strip */}
        {showSearch && (
          <div className="px-4 pb-3">
            <div className="flex items-center bg-white dark:bg-slate-900 rounded-full px-3.5 py-2 shadow-inner border border-emerald-400/30 text-slate-800 dark:text-slate-100">
              <FaSearch className="text-slate-400 text-xs mr-2 flex-shrink-0" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search pickups or scrap..."
                aria-label="Search pickups or scrap"
                className="w-full bg-transparent text-xs font-semibold placeholder-slate-400 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="touch-target mr-1 p-1 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <FaTimes className="text-xs" aria-hidden="true" />
                </button>
              )}
              <button 
                type="button"
                onClick={() => {
                  triggerHaptic(30);
                  onOpenScanner();
                }}
                className="touch-target rounded-lg bg-emerald-500/10 p-1.5 text-emerald-600 transition hover:bg-emerald-500/20 active:scale-90"
                aria-label="Scan QR code"
                title="Scan QR Code"
              >
                <FaQrcode className="text-sm" />
              </button>
            </div>
          </div>
        )}

        {title && !showSearch && (
          <div className="px-4 pb-2.5 flex items-center justify-between">
            <h1 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-wide flex items-center space-x-1.5">
              <span>{title}</span>
            </h1>
          </div>
        )}
      </header>

      {/* Citizen Notification Modal */}
      <AnimatePresence>
        {showNotificationModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowNotificationModal(false)}
          >
            <motion.div 
              ref={notificationDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="citizen-notifications-title"
              tabIndex={-1}
              onClick={(event) => event.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 id="citizen-notifications-title" className="text-xs font-black text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <FaBell className="text-emerald-500" aria-hidden="true" />
                  <span>Citizen Notifications</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNotificationModal(false)}
                  className="touch-target text-slate-400 p-1"
                  aria-label="Close notifications"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-500/20">
                  <p className="font-bold text-slate-900 dark:text-white">No new notifications</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Pickup updates, payout confirmations and support replies will appear here.</p>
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
    </>
  );
};

export default MobileCitizenHeader;
