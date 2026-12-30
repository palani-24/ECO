import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBars, FaCheck, FaLeaf, FaTimes } from 'react-icons/fa';

const navLinks = [
  { label: 'Home', to: '/landing' },
  { label: 'About', href: '/landing#about' },
  { label: 'Features', href: '/landing#features' },
  { label: 'Contact', href: '/landing#contact' },
];

const AuthLayout = ({
  children,
  title,
  subtitle,
  badge,
  sideTitle,
  sideText,
  sidePoints = [],
  footerText = '© 2026 EcoReward Platform • Smart Waste & EV Recycling Grid',
  backgroundImage = '/images/eco_sprout_auth_bg.jpg',
  maxWidth = 'max-w-[460px]',
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const headerCta = pathname === '/login'
    ? { label: 'Create account', to: '/signup' }
    : { label: 'Login', to: '/login' };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#F5F7F1] font-sans text-[#10231B]">
      <header
        className="relative z-20 w-full px-4 pb-2 pt-4 sm:px-6 lg:px-10"
        style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4">
          <Link to="/landing" className="group flex items-center gap-3" aria-label="EcoReward home">
            <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#0B2A1E] text-[#D7F27C] shadow-[0_10px_24px_-12px_rgba(11,42,30,0.8)] transition-transform group-hover:-rotate-6">
              <FaLeaf className="text-base" aria-hidden="true" />
            </span>
            <span className="leading-none">
              <span className="block font-display text-[15px] font-bold tracking-[-0.01em] text-[#0B2A1E]">EcoReward</span>
              <span className="mt-1 block text-[11px] font-medium text-[#5B6B62]">Recycle today, reward tomorrow</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 text-sm font-medium text-[#42554A] md:flex" aria-label="Primary">
            {navLinks.map((item) => item.to ? (
              <Link key={item.label} to={item.to} className="rounded-full px-3.5 py-2 transition-colors hover:bg-[#0B2A1E]/5 hover:text-[#0B2A1E]">{item.label}</Link>
            ) : (
              <a key={item.label} href={item.href} className="rounded-full px-3.5 py-2 transition-colors hover:bg-[#0B2A1E]/5 hover:text-[#0B2A1E]">{item.label}</a>
            ))}
            <Link to={headerCta.to} className="ml-2 rounded-full bg-[#0B2A1E] px-5 py-2.5 text-sm font-semibold text-[#F3F8F2] transition-colors hover:bg-[#143B2C]">
              {headerCta.label}
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="touch-target grid place-items-center rounded-xl border border-[#D8E2D9] bg-white p-2.5 text-[#0B2A1E] md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="auth-mobile-nav"
          >
            {mobileMenuOpen ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="auth-mobile-nav"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mx-auto mt-3 max-w-[1320px] rounded-2xl border border-[#D8E2D9] bg-white p-3 shadow-[0_24px_50px_-30px_rgba(11,42,30,0.35)] md:hidden"
            >
              <div className="flex flex-col gap-1 text-sm font-medium text-[#42554A]">
                {navLinks.map((item) => item.to ? (
                  <Link key={item.label} to={item.to} onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3.5 py-2.5 hover:bg-[#F3F6F1]">{item.label}</Link>
                ) : (
                  <a key={item.label} href={item.href} onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3.5 py-2.5 hover:bg-[#F3F6F1]">{item.label}</a>
                ))}
                <Link to={headerCta.to} onClick={() => setMobileMenuOpen(false)} className="mt-1 rounded-xl bg-[#0B2A1E] px-3.5 py-3 text-center font-semibold text-white">{headerCta.label}</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 px-4 pb-5 focus:outline-none sm:px-6 lg:px-10"
      >
        <div className="mx-auto grid max-w-[1320px] items-stretch gap-6 md:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
          <motion.aside
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="relative hidden min-h-[520px] overflow-hidden rounded-[32px] bg-[#0B2A1E] p-7 text-white md:flex md:flex-col md:justify-between lg:p-10"
          >
            <div className="absolute inset-0" aria-hidden="true">
              <img src={backgroundImage} alt="" className="h-full w-full object-cover opacity-40 saturate-[0.85]" />
              <div className="absolute inset-0 bg-[#0B2A1E]/60" />
              <div className="auth-grid absolute inset-0" />
            </div>

            <div className="relative">
              {badge && (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7F27C]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D7F27C]" aria-hidden="true" />
                  {badge}
                </span>
              )}
              <h2 className="mt-4 text-balance font-display text-[28px] font-bold leading-[1.05] tracking-[-0.03em] text-white lg:text-[36px] xl:text-[42px]">
                {sideTitle}
              </h2>
              {sideText && (
                <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-[#C6D9CD]">
                  {sideText}
                </p>
              )}
            </div>

            {sidePoints.length > 0 && (
              <div className="relative mt-6 space-y-2">
                {sidePoints.map((point, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-sm">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#D7F27C] text-[9px] text-[#0B2A1E]">
                      <FaCheck aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold leading-snug text-white">{point.title}</p>
                      {point.text && <p className="mt-0.5 text-xs leading-relaxed text-[#AFC8B9]">{point.text}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.aside>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
            className={`mx-auto w-full self-center md:mx-0 md:justify-self-end ${maxWidth}`}
          >
            <div className="rounded-[28px] border border-[#DDE7DD] bg-white p-5 shadow-[0_30px_70px_-40px_rgba(11,42,30,0.4)] sm:p-6">
              {badge && (
                <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0D7A52]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D7A52]" aria-hidden="true" />
                  {badge}
                </span>
              )}
              <h1 className="mt-2.5 text-balance font-display text-[27px] font-bold leading-[1.08] tracking-[-0.03em] text-[#0B2A1E] sm:text-[30px]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-[#5B6B62]">{subtitle}</p>
              )}
              <div className="mt-5">{children}</div>
            </div>
          </motion.section>
        </div>
      </main>

      <footer
        className="relative z-10 px-4 pb-4 text-center text-[11px] font-medium text-[#73847A]"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {footerText}
      </footer>
    </div>
  );
};

export default AuthLayout;
