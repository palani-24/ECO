import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(() => ({ user: null, loading: false }))
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));

vi.mock('react-router-dom', () => {
  const actual = vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    Link: ({ children, to }) => React.createElement('a', { href: to }, children)
  };
});

import { useAuth } from '../context/AuthContext';
import Login from '../pages/Login.jsx';
import Signup from '../pages/Signup.jsx';

const mockLogin = vi.fn();
const mockSignup = vi.fn();

useAuth.mockImplementation(() => ({
  login: mockLogin,
  signup: mockSignup,
  user: null,
  loading: false
}));

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLogin.mockResolvedValue({ success: false, message: 'Invalid credentials' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not pre-fill a password', () => {
    render(<Login />);

    const passwordInput = screen.getByPlaceholderText('Enter your password');
    expect(passwordInput.value).toBe('');
    expect(passwordInput.type).toBe('password');
  });

  it('does not hardcode a demo password in the login handler', async () => {
    const user = await userEvent.setup();
    mockLogin.mockResolvedValue({ success: true, user: { name: 'Test', role: 'user' } });
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('Enter email or mobile number');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const signIn = screen.getByRole('button', { name: /Sign In/i });

    await user.clear(emailInput);
    await user.type(emailInput, 'citizen@example.com');
    await user.type(passwordInput, 'StrongPass123!');
    fireEvent.click(signIn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('citizen@example.com', 'StrongPass123!', 'user');
    });
    const callArgs = mockLogin.mock.calls[mockLogin.mock.calls.length - 1];
    expect(callArgs[1]).not.toBe('Eco@Secure2026!');
  });

  it('shows error when login fails', async () => {
    const user = await userEvent.setup();
    mockLogin.mockResolvedValue({ success: false, message: 'Invalid email or password' });
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('Enter email or mobile number');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const signIn = screen.getByRole('button', { name: /Sign In/i });

    await user.type(emailInput, 'citizen@example.com');
    await user.type(passwordInput, 'wrongpassword');
    fireEvent.click(signIn);

    await waitFor(() => {
      expect(screen.getByText(/Invalid email or password/i)).toBeInTheDocument();
    });
  });
});

describe('Signup page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignup.mockResolvedValue({ success: true, user: { name: 'New User' } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires password of at least 8 characters', async () => {
    const user = await userEvent.setup();
    render(<Signup />);

    const passwordInput = screen.getByPlaceholderText(/password/i);
    await user.type(passwordInput, '1234');
    fireEvent.click(screen.getByText(/Create Citizen Account/i));

    expect(mockSignup).not.toHaveBeenCalled();
  });

  it('calls signup with the user-provided password (not a hardcoded one)', async () => {
    const user = await userEvent.setup();
    render(<Signup />);

    await user.type(screen.getByPlaceholderText(/Your full name/i), 'Test User');
    await user.type(screen.getByPlaceholderText(/you@example.com/), 'new@example.com');
    await user.type(screen.getByPlaceholderText(/10-digit mobile/i), '9876543210');
    await user.type(screen.getByPlaceholderText(/Min 8 characters/i), 'StrongPass123!');
    await user.type(screen.getByPlaceholderText(/Re-enter password/i), 'StrongPass123!');
    fireEvent.click(screen.getByText(/Create Citizen Account/i));

    await waitFor(() => {
      expect(mockSignup).toHaveBeenCalled();
    });
    const callArgs = mockSignup.mock.calls[0][0];
    expect(callArgs.password).toBe('StrongPass123!');
    expect(callArgs.password).not.toBe('Eco@Secure2026!');
  });
});
