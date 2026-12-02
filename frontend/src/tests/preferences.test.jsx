import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useRef } from 'react';

import { LanguageProvider, useLanguage, translations } from '../context/LanguageContext';
import { PreferencesProvider, usePreferences } from '../context/PreferencesContext';
import PreferencesMenu from '../components/PreferencesMenu.jsx';
import { useDialogA11y } from '../hooks/useDialogA11y';

const LanguageProbe = () => {
  const { lang, setLang, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="translated">{t('dashboard')}</span>
      <button type="button" onClick={() => setLang('ta')}>Tamil</button>
    </div>
  );
};

const PreferencesProbe = () => {
  const { isDark, toggleTheme, textScale, setTextScale } = usePreferences();
  return (
    <div>
      <span data-testid="theme">{isDark ? 'dark' : 'light'}</span>
      <span data-testid="text-scale">{textScale}</span>
      <button type="button" onClick={toggleTheme}>Toggle theme</button>
      <button type="button" onClick={() => setTextScale('large')}>Large text</button>
    </div>
  );
};

const DialogHarness = ({ onClose }) => {
  const dialogRef = useDialogA11y(true, onClose);
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" tabIndex={-1}>
      <button type="button">Confirm</button>
    </div>
  );
};

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  document.documentElement.lang = 'en';
});

describe('LanguageContext', () => {
  it('defaults to English and switches to valid Tamil translations', async () => {
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(screen.getByTestId('translated')).toHaveTextContent('Dashboard');

    await user.click(screen.getByRole('button', { name: 'Tamil' }));

    expect(screen.getByTestId('lang')).toHaveTextContent('ta');
    expect(screen.getByTestId('translated')).toHaveTextContent(translations.ta.dashboard);
    expect(document.documentElement.lang).toBe('ta');
    expect(localStorage.getItem('ecoreward_lang')).toBe('ta');
  });

  it('contains no mixed-script corruption in Tamil strings', () => {
    const tamil = translations.ta;
    // Every Tamil label must contain at least one Tamil character, and none of
    // the obviously foreign scripts that previously leaked into the file.
    const foreign = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u097F\u4E00-\u9FFF]/;
    Object.entries(tamil).forEach(([key, value]) => {
      if (key === 'rupees') return;
      expect(value, `${key} should be Tamil text`).toMatch(/[\u0B80-\u0BFF]/);
      expect(value, `${key} must not mix foreign scripts`).not.toMatch(foreign);
    });
  });
});

describe('PreferencesContext', () => {
  it('applies and persists the dark theme class', async () => {
    const user = userEvent.setup();
    render(
      <PreferencesProvider>
        <PreferencesProbe />
      </PreferencesProvider>
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('light');
    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('applies the large-text accessibility preference', async () => {
    const user = userEvent.setup();
    render(
      <PreferencesProvider>
        <PreferencesProbe />
      </PreferencesProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Large text' }));
    expect(document.documentElement.classList.contains('large-text')).toBe(true);
    expect(localStorage.getItem('ecoreward_text_scale')).toBe('large');
  });
});

describe('PreferencesMenu', () => {
  const renderMenu = () =>
    render(
      <LanguageProvider>
        <PreferencesProvider>
          <PreferencesMenu tone="light" />
        </PreferencesProvider>
      </LanguageProvider>
    );

  it('opens an accessible dialog and closes on Escape', async () => {
    const user = userEvent.setup();
    renderMenu();

    const trigger = screen.getByRole('button', { name: 'Display and accessibility options' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Display and accessibility preferences' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('switches language from the preferences dialog', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Display and accessibility options' }));
    await user.click(screen.getByRole('button', { name: 'தமிழ்' }));

    expect(document.documentElement.lang).toBe('ta');
    expect(localStorage.getItem('ecoreward_lang')).toBe('ta');
  });
});

describe('useDialogA11y', () => {
  it('closes on Escape and restores focus to the previously active element', () => {
    const onClose = vi.fn();
    const outside = document.createElement('button');
    outside.textContent = 'Outside';
    document.body.appendChild(outside);
    outside.focus();
    expect(document.activeElement).toBe(outside);

    const { unmount } = render(<DialogHarness onClose={onClose} />);

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });
});
