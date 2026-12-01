import React from 'react';
import { FaTimes } from 'react-icons/fa';

/**
 * Accessible close button with aria-label for screen readers.
 * Use this instead of raw <button><FaTimes /></button> patterns.
 */
const AccessibleCloseButton = ({ onClose, ariaLabel = 'Close', className = '' }) => (
  <button
    onClick={onClose}
    aria-label={ariaLabel}
    className={`text-slate-400 hover:text-white p-1 rounded-full transition-colors ${className}`}
  >
    <FaTimes className="w-4 h-4" />
  </button>
);

export default AccessibleCloseButton;
