import React, { useEffect, useRef, useState } from 'react';
import { FaSlidersH, FaTimes } from 'react-icons/fa';
import { useLanguage } from '../context/LanguageContext';
import { usePreferences } from '../context/PreferencesContext';

const ToggleRow = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50/60 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/30"
  >
    <span className="min-w-0">
      <span className="block text-xs font-black text-slate-800 dark:text-slate-100">{label}</span>
      <span className="mt-0.5 block text-[10px] font-semibold leading-snug text-slate-500 dark:text-slate-400">{description}</span>
    </span>
    <span
      aria-hidden="true"
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`}
      />
    </span>
  </button>
);

/**
 * Accessible display & accessibility preferences. On phones it opens as a
 * safe-area-aware bottom sheet; on laptops it anchors under the trigger.
 */
const PreferencesMenu = ({ tone = 'dark' }) => {
  const { lang, setLang, t, availableLanguages } = useLanguage();
  const {
    isDark, compact, setCompact, reduceMotion, setReduceMotion,
    haptics, setHaptics, textScale, setTextScale, setTheme
  } = usePreferences();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        !panelRef.current?.contains(event.target) &&
        !triggerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      panelRef.current?.querySelector('button')?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const resetPreferences = () => {
    setTheme('light');
    setCompact(false);
    setReduceMotion(false);
    setHaptics(true);
    setTextScale('normal');
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className={`touch-target inline-flex items-center justify-center rounded-xl border p-2 transition active:scale-95 ${
          tone === 'light'
            ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            : 'border-white/20 bg-white/15 text-white hover:bg-white/25'
        }`}
        aria-label="Display and accessibility options"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="eco-preferences-panel"
        title="Display & accessibility"
      >
        <FaSlidersH className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[70] bg-slate-950/40 backdrop-blur-[2px] sm:hidden"
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
          />
          <div
            id="eco-preferences-panel"
            ref={panelRef}
            role="dialog"
            aria-label="Display and accessibility preferences"
            aria-modal="false"
            className="platform-scroll fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[80] max-h-[80dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 sm:max-h-[75dvh]"
          >
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">Display & accessibility</h2>
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Saved on this device</p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="touch-target rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close preferences"
              >
                <FaTimes className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <section aria-labelledby="pref-language-label" className="mb-3">
              <h3 id="pref-language-label" className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('language')}
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {availableLanguages.map((language) => (
                  <button
                    key={language.code}
                    type="button"
                    onClick={() => setLang(language.code)}
                    aria-pressed={lang === language.code}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                      lang === language.code
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {language.nativeName}
                  </button>
                ))}
              </div>
            </section>

            <section aria-labelledby="pref-theme-label" className="mb-3">
              <h3 id="pref-theme-label" className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('theme')}
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  aria-pressed={!isDark}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    !isDark
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {t('lightTheme')}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  aria-pressed={isDark}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    isDark
                      ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {t('darkTheme')}
                </button>
              </div>
            </section>

            <section aria-labelledby="pref-display-label" className="space-y-1.5">
              <h3 id="pref-display-label" className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Reading & interaction
              </h3>
              <ToggleRow
                label="Large text"
                description="Increase text size across the app."
                checked={textScale === 'large'}
                onChange={() => setTextScale(textScale === 'large' ? 'normal' : 'large')}
              />
              <ToggleRow
                label="Compact layout"
                description="Reduce spacing to fit more on small screens."
                checked={compact}
                onChange={() => setCompact(!compact)}
              />
              <ToggleRow
                label="Reduce motion"
                description="Minimise animations and transitions."
                checked={reduceMotion}
                onChange={() => setReduceMotion(!reduceMotion)}
              />
              <ToggleRow
                label="Haptic feedback"
                description="Vibrate briefly on supported Android devices."
                checked={haptics}
                onChange={() => setHaptics(!haptics)}
              />
            </section>

            <button
              type="button"
              onClick={resetPreferences}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Reset display preferences
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default PreferencesMenu;
