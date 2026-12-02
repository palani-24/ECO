import React from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import MobileAdminHeader from './MobileAdminHeader';
import MobileAdminNav from './MobileAdminNav';
import { getPageBackground } from '../utils/pageBackgrounds';

const AdminLayout = ({ children, hideFooter = false, title = 'Admin Console', bgImage }) => {
  const location = useLocation();
  const bg = getPageBackground(location.pathname, bgImage);

  return (
    <div className="relative min-h-screen bg-[#f3f8f6] dark:bg-[#06131d] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      <div
        key={bg.image}
        className="fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0 transition-all duration-700 ease-in-out opacity-[0.14] dark:opacity-[0.26]"
        style={{ backgroundImage: `url('${bg.image}')`, backgroundAttachment: 'fixed', filter: bg.blur || 'brightness(1.0) saturate(1.05)' }}
      />
      <div className={`fixed inset-0 ${bg.overlay || 'bg-gradient-to-b from-white/30 via-white/10 to-slate-900/5 dark:from-slate-950/20 dark:via-transparent dark:to-slate-950/45'} pointer-events-none z-0 transition-all duration-700`} />
      <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(900px_420px_at_15%_-5%,rgba(16,185,129,0.1),transparent_55%),radial-gradient(700px_360px_at_95%_0%,rgba(59,130,246,0.06),transparent_50%)] dark:bg-[radial-gradient(900px_420px_at_15%_-5%,rgba(16,185,129,0.12),transparent_55%),radial-gradient(700px_360px_at_95%_0%,rgba(59,130,246,0.08),transparent_50%)]" />

      <div className="sticky top-0 z-50 hidden md:block">
        <Navbar />
      </div>
      <div className="sticky top-0 z-50 block md:hidden">
        <MobileAdminHeader title={title} />
      </div>

      <div className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 py-3 md:py-5 gap-4 lg:gap-6 flex flex-col md:flex-row min-w-0">
        <div className="hidden md:block flex-shrink-0 sticky top-[4.5rem] self-start w-[17rem] xl:w-[19rem]">
          <Sidebar />
        </div>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 min-w-0 space-y-5 md:space-y-6 pb-28 md:pb-10 focus:outline-none"
        >
          {children}
        </main>
      </div>

      <div className="block md:hidden">
        <MobileAdminNav />
      </div>
    </div>
  );
};

export default AdminLayout;
