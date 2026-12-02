import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaBars, FaBell, FaTruck, FaBolt, FaTimes, 
  FaArrowLeft, FaBatteryThreeQuarters
} from 'react-icons/fa';
import { triggerHaptic } from '../utils/mobileNative';
import PreferencesMenu from './PreferencesMenu';
import { useDialogA11y } from '../hooks/useDialogA11y';

const MobileDriverHeader = ({ 
  title, 
  showBack = false, 
  isOnline = true, 
  onToggleDuty = () => {},
  batteryLevel = 84 
}) => {
  const navigate = useNavigate();
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const notificationDialogRef = useDialogA11y(showNotificationModal, () => setShowNotificationModal(false));

  return (
    <>
      <header
        className="sticky top-0 z-40 bg-white/95 dark:bg-[#071518]/95 backdrop-blur-md text-slate-800 dark:text-slate-100 border-b-2 border-slate-200/90 dark:border-emerald-500/30 shadow-xs transition-colors duration-300"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="px-4 py-2.5 flex items-center justify-between">
          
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
                onClick={() => {
                  triggerHaptic(20);
                  window.dispatchEvent(new CustomEvent('toggle-mobile-driver-drawer'));
                }}
                className="touch-target p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                aria-label="Open Driver Operations Menu"
                aria-haspopup="dialog"
              >
                <FaBars className="text-lg" />
              </button>
            )}

            {/* App Title & Role Badge */}
            <button
              type="button"
              className="flex min-w-0 items-center space-x-2 text-left"
              onClick={() => navigate('/driver')}
              aria-label="Go to driver dashboard"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 shadow-inner dark:text-emerald-400">
                <FaTruck className="text-sm" aria-hidden="true" />
              </div>
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-black tracking-wider text-slate-900 dark:text-white">
                  ECOREWARD
                </span>
                <span className="block truncate text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  EV Fleet Driver
                </span>
              </div>
            </button>
          </div>

          {/* Right Controls: Duty Toggle, Battery & Notifications */}
          <div className="flex items-center space-x-2">
            
            {/* Online / Offline Duty Pill */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(25);
                onToggleDuty();
              }}
              className={`touch-target px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide flex items-center space-x-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer border ${
                isOnline 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-600' 
                  : 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-600'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
              <span>{isOnline ? 'ON DUTY' : 'OFF DUTY'}</span>
            </button>

            {/* EV Battery Indicator */}
            <div className="hidden sm:flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono font-bold text-slate-800 dark:text-slate-200">
              <FaBatteryThreeQuarters className="text-emerald-600 dark:text-emerald-400" />
              <span>{batteryLevel}%</span>
            </div>

            <PreferencesMenu tone="light" />

            {/* Notification Bell */}
            <button 
              type="button" 
              onClick={() => {
                triggerHaptic(20);
                setShowNotificationModal(true);
              }}
              className="touch-target relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95 cursor-pointer text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
              aria-label="Driver Notifications"
            >
              <FaBell className="text-base" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full animate-ping"></span>
            </button>
          </div>
        </div>

        {title && (
          <div className="px-4 pb-2 pt-0.5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <h1 className="text-xs font-black text-slate-800 dark:text-slate-200 tracking-wide flex items-center space-x-1.5">
              <span>{title}</span>
            </h1>
          </div>
        )}
      </header>

      {/* Driver Notification Modal */}
      <AnimatePresence>
        {showNotificationModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowNotificationModal(false)}
          >
            <motion.div 
              ref={notificationDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="driver-notifications-title"
              tabIndex={-1}
              onClick={(event) => event.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 id="driver-notifications-title" className="text-xs font-black text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <FaBell className="text-emerald-500" aria-hidden="true" />
                  <span>Dispatch Alerts</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNotificationModal(false)}
                  className="touch-target text-slate-400 p-1"
                  aria-label="Close driver notifications"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-500/20">
                  <p className="font-bold text-slate-900 dark:text-white">No dispatch alerts right now</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">New pickup requests and charger updates appear here as they arrive.</p>
                </div>
              </div>

              <button 
                onClick={() => setShowNotificationModal(false)}
                className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                Close alerts
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default MobileDriverHeader;
