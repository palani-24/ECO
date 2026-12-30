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
    <div className="relative flex min-h-screen flex-col bg-[#f3f8f6] font-sans text-slate-900 transition-colors duration-300 dark:bg-[#06131d] dark:text-slate-100 md:bg-paper md:text-[#10231B] md:dark:bg-[#06130D] md:dark:text-[#F3F8F2]">
      <div
        key={bg.image}
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-[0.14] transition-all duration-700 ease-in-out pointer-events-none dark:opacity-[0.26] md:opacity-[0.06] md:dark:opacity-[0.12]"
        style={{ backgroundImage: `url('${bg.image}')`, backgroundAttachment: 'fixed', filter: bg.blur || 'brightness(1.0) saturate(1.05)' }}
      />
      <div className={`fixed inset-0 ${bg.overlay || 'bg-gradient-to-b from-white/30 via-white/10 to-slate-900/5 dark:from-slate-950/20 dark:via-transparent dark:to-slate-950/45'} pointer-events-none z-0 transition-all duration-700 md:hidden`} />
      <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(900px_420px_at_15%_-5%,rgba(16,185,129,0.1),transparent_55%),radial-gradient(700px_360px_at_95%_0%,rgba(59,130,246,0.06),transparent_50%)] dark:bg-[radial-gradient(900px_420px_at_15%_-5%,rgba(16,185,129,0.12),transparent_55%),radial-gradient(700px_360px_at_95%_0%,rgba(59,130,246,0.08),transparent_50%)] md:hidden" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 hidden bg-[linear-gradient(180deg,rgba(245,247,241,0.65)_0%,rgba(245,247,241,0.9)_38%,rgba(245,247,241,0.98)_100%)] dark:bg-[linear-gradient(180deg,rgba(10,31,22,0.75)_0%,rgba(6,19,13,0.92)_38%,rgba(6,19,13,0.98)_100%)] md:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 hidden bg-[radial-gradient(900px_420px_at_12%_-8%,rgba(13,122,82,0.08),transparent_58%),radial-gradient(620px_280px_at_96%_0%,rgba(215,242,124,0.16),transparent_55%)] dark:bg-[radial-gradient(900px_420px_at_12%_-8%,rgba(13,122,82,0.2),transparent_58%),radial-gradient(620px_280px_at_96%_0%,rgba(215,242,124,0.05),transparent_55%)] md:block"
      />

      <div className="sticky top-0 z-50 hidden md:block">
        <Navbar />
      </div>
      <div className="sticky top-0 z-50 block md:hidden">
        <MobileAdminHeader title={title} />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1520px] flex-1 flex-col gap-4 px-3 py-3 sm:px-5 md:flex-row md:gap-6 md:py-6 lg:px-6 xl:px-8">
        <div className="sticky top-[4.25rem] hidden w-[17rem] flex-shrink-0 self-start md:block xl:w-[18.5rem]">
          <Sidebar />
        </div>
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 space-y-5 pb-28 focus:outline-none md:space-y-6 md:pb-10">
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
