import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('../utils/api', () => ({
  default: { put: vi.fn(), delete: vi.fn() }
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      _id: 'user1',
      name: 'Test User',
      email: 'test@example.com',
      phone: '+91 98765 43210',
      points: 500,
      role: 'user',
      addresses: [],
      profileImage: ''
    },
    updateProfile: vi.fn(() => Promise.resolve({ success: true })),
    addAddress: vi.fn(),
    removeAddress: vi.fn(),
    setDefaultAddress: vi.fn(),
    logout: vi.fn()
  })
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));

vi.mock('../components/UserLayout', () => ({
  default: ({ children }) => React.createElement('div', { 'data-testid': 'user-layout' }, children)
}));

import Profile from '../pages/user/Profile.jsx';

describe('Profile page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the profile page with user data', async () => {
    render(React.createElement(Profile));

    await waitFor(() => {
      expect(screen.getByText(/Test User/i)).toBeInTheDocument();
    });
  });

  it('requires current password when changing password', async () => {
    render(React.createElement(Profile));

    const securityTab = screen.getByRole('button', { name: /Security/i });
    fireEvent.click(securityTab);

    const changePasswordBtn = screen.getByRole('button', { name: /Change Password/i });
    fireEvent.click(changePasswordBtn);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Current Password/i)).toBeInTheDocument();
    });

    // Try to submit without current password - should show error
    const newPasswordInput = screen.getAllByPlaceholderText(/New Password \(min 8 characters\)/i)[0];
    await userEvent.type(newPasswordInput, 'NewPass123!');
    const confirmPasswordInput = screen.getByPlaceholderText(/Confirm New Password/i);
    await userEvent.type(confirmPasswordInput, 'NewPass123!');

    const updateButton = screen.getByRole('button', { name: /Update Password/i });
    fireEvent.click(updateButton);

    const errors = screen.getAllByText(/current password/i);
    expect(errors.length).toBeGreaterThanOrEqual(1);
  }, 15000);

  it('submits password change with current password', async () => {
    render(React.createElement(Profile));

    const securityTab = screen.getByRole('button', { name: /Security/i });
    fireEvent.click(securityTab);

    const changePasswordBtn = screen.getByRole('button', { name: /Change Password/i });
    fireEvent.click(changePasswordBtn);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Current Password/i)).toBeInTheDocument();
    });

    const currentPasswordInput = screen.getByPlaceholderText(/Current Password/i);
    await userEvent.type(currentPasswordInput, 'CurrentPass123!');

    const newPasswordInput = screen.getAllByPlaceholderText(/New Password \(min 8 characters\)/i)[0];
    await userEvent.type(newPasswordInput, 'NewPass123!');
    const confirmPasswordInput = screen.getByPlaceholderText(/Confirm New Password/i);
    await userEvent.type(confirmPasswordInput, 'NewPass123!');

    const updateButton = screen.getByRole('button', { name: /Update Password/i });
    fireEvent.click(updateButton);

    // Should not show error about missing current password
    await waitFor(() => {
      expect(screen.queryByText(/current password/i)).not.toBeInTheDocument();
    }, { timeout: 5000 });
  }, 15000);
});
