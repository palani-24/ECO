import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBars, FaLeaf, FaTimes } from 'react-icons/fa';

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

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden font-sans text-white">
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat z-0"
        style={{ backgroundImage: `url('${backgroundImage}')`, filter: 'brightness(0.72) saturate(1.05)' }}
      />
      <div className="fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.18),transparent_45%),linear-gradient(180deg,rgba(2,6,23,0.35)_0%,rgba(2,6,23,0.25)_35%,rgba(2,6,23,0.55)_100%)]" />
      <div className="fixed inset-0 z-0 backdrop-blur-[1px]" />

      <header
        className="relative z-20 w-full px-4 sm:px-8 lg:px-12 py-5"
        style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/landing" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 flex items-center justify-center text-emerald-300 shadow-lg shadow-black/10 group-hover:scale-105 transition-transform">
              <FaLeaf className="text-base" />
            </div>
            <div className="leading-none">
              <span className="block font-black tracking-[0.14em] text-sm sm:text-base text-white">ECOREWARD</span>
              <span className="block text-[10px] font-semibold text-emerald-200/90 mt-1 tracking-wide">Recycle Today, Reward Tomorrow</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-white/85">
            {navLinks.map((item) => item.to ? (
              <Link key={item.label} to={item.to} className="px-3 py-2 rounded-lg hover:text-white hover:bg-white/10 transition-all">{item.label}</Link>
            ) : (
              <a key={item.label} href={item.href} className="px-3 py-2 rounded-lg hover:text-white hover:bg-white/10 transition-all">{item.label}</a>
            ))}
            <Link to="/login" className="ml-2 px-4 py-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/18 backdrop-blur-md font-bold transition-all">Login</Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="touch-target md:hidden p-2.5 rounded-xl bg-white/12 backdrop-blur-md border border-white/20 text-white"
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
              className="md:hidden max-w-7xl mx-auto mt-3 p-4 rounded-2xl bg-slate-950/75 backdrop-blur-xl border border-white/10 shadow-2xl"
            >
              <div className="flex flex-col gap-1 text-sm font-semibold">
                {navLinks.map((item) => item.to ? (
                  <Link key={item.label} to={item.to} onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl hover:bg-white/10">{item.label}</Link>
                ) : (
                  <a key={item.label} href={item.href} onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-xl hover:bg-white/10">{item.label}</a>
                ))}
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="mt-1 px-3 py-2.5 rounded-xl bg-emerald-600/90 text-center font-bold">Login</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 px-4 sm:px-6 lg:px-8 pb-8 pt-2 sm:pt-6 focus:outline-none"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-[1fr_minmax(0,460px)] gap-8 lg:gap-10 items-center min-h-[calc(100dvh-170px)]">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="hidden lg:block max-w-xl"
          >
            {badge && (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-bold tracking-[0.16em] uppercase text-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {badge}
              </span>
            )}
            <h2 className="mt-5 text-4xl xl:text-5xl font-black tracking-tight leading-[1.08] text-white drop-shadow-sm">
              {sideTitle}
            </h2>
            <p className="mt-4 text-base text-white/78 leading-relaxed max-w-lg">
              {sideText}
            </p>
            {sidePoints.length > 0 && (
              <div className="mt-7 grid gap-3">
                {sidePoints.map((point, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-2xl bg-white/6 border border-white/10 backdrop-blur-sm">
                    <div className="mt-0.5 w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/20 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{point.title}</p>
                      {point.text && <p className="text-xs text-white/65 mt-0.5 leading-relaxed">{point.text}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className={`w-full ${maxWidth} mx-auto lg:mx-0 lg:justify-self-end`}
          >
            <div className="relative rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 backdrop-blur-2xl bg-slate-950/28 border border-white/18 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)] overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/[0.03] to-transparent pointer-events-none" />
              <div className="absolute -top-24 -right-16 w-48 h-48 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-16 w-48 h-48 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                {badge && <div className="lg:hidden mb-4 flex justify-center"><span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold tracking-[0.14em] uppercase text-emerald-200"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />{badge}</span></div>}
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white text-center">{title}</h1>
                {subtitle && <p className="mt-2 text-sm text-white/72 text-center leading-relaxed">{subtitle}</p>}
                <div className="mt-6">{children}</div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      <footer
        className="relative z-10 px-4 pb-5 text-center text-[11px] sm:text-xs font-medium text-white/65"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {footerText}
      </footer>
    </div>
  );
};

export default AuthLayout;
