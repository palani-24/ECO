import React from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import MobileCitizenHeader from './MobileCitizenHeader';
import MobileCitizenNav from './MobileCitizenNav';
import { getPageBackground } from '../utils/pageBackgrounds';

const UserLayout = ({ children, hideFooter = false, bgImage }) => {
  const location = useLocation();
  const bg = getPageBackground(location.pathname, bgImage);

  // Detect cinematic mode (overlay starts with bg-[radial-gradient or is raw CSS)
  const isCinematic = bg.overlay?.startsWith('bg-[radial-gradient');

  // Build inline vignette style for cinematic pages
  const vignetteStyle = isCinematic
    ? {
        background:
          'radial-gradient(ellipse at center, transparent 20%, rgba(2,6,15,0.3) 65%, rgba(2,6,15,0.68) 100%)',
      }
    : null;

  return (
    <div className="relative min-h-screen bg-[#f3f8f6] dark:bg-[#06131d] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      <div
        key={bg.image}
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0 transition-all duration-700 ease-in-out opacity-[0.14] dark:opacity-[0.28]"
        style={{ backgroundImage: `url('${bg.image}')`, backgroundAttachment: 'fixed', filter: bg.blur || 'brightness(1.0) saturate(1.08)' }}
      />
      {isCinematic ? (
        <div className="fixed inset-0 pointer-events-none z-0 transition-all duration-700 dark:block hidden" style={vignetteStyle} />
      ) : (
        <div className={`fixed inset-0 ${bg.overlay || 'bg-gradient-to-b from-white/35 via-white/10 to-slate-900/5 dark:from-slate-950/20 dark:via-transparent dark:to-slate-950/45'} pointer-events-none z-0 transition-all duration-700`} />
      )}
      <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(900px_420px_at_15%_-5%,rgba(16,185,129,0.12),transparent_55%),radial-gradient(700px_360px_at_95%_0%,rgba(20,184,166,0.08),transparent_50%)] dark:bg-[radial-gradient(900px_420px_at_15%_-5%,rgba(16,185,129,0.14),transparent_55%),radial-gradient(700px_360px_at_95%_0%,rgba(6,182,212,0.08),transparent_50%)]" />
      <div className={`fixed top-[-10%] left-[15%] w-[500px] h-[500px] rounded-full ${bg.orbs?.c1 || 'bg-emerald-400/10 dark:bg-emerald-500/10'} blur-[120px] pointer-events-none z-0 transition-colors duration-700`} />
      <div className={`fixed top-[40%] right-[10%] w-[450px] h-[450px] rounded-full ${bg.orbs?.c2 || 'bg-teal-400/10 dark:bg-teal-500/10'} blur-[130px] pointer-events-none z-0 transition-colors duration-700`} />

      <div className="sticky top-0 z-50 hidden md:block">
        <Navbar />
      </div>
      <div className="sticky top-0 z-50 block md:hidden">
        <MobileCitizenHeader />
      </div>

      <div className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 py-3 md:py-5 gap-4 lg:gap-6 flex flex-col md:flex-row min-w-0">
        <div className="hidden md:block flex-shrink-0 sticky top-[4.5rem] self-start w-[17rem] xl:w-[19rem]">
          <Sidebar />
        </div>
        <main id="main-content" className="flex-1 min-w-0 space-y-5 md:space-y-6 pb-28 md:pb-10" tabIndex={-1}>
          {children}
        </main>
      </div>

      <div className="block md:hidden">
        <MobileCitizenNav />
      </div>
    </div>
  );
};

export default UserLayout;

