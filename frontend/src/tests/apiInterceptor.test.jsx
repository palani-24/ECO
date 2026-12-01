import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import React from 'react';

import axios from 'axios';
vi.mock('axios');

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false })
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

let originalLocation;
let dispatchSpy;
let responseRejectedHandler;

describe('API 401 interceptor', () => {
  let mockAxiosInstance;

  beforeEach(() => {
    vi.clearAllMocks();
    originalLocation = Object.getOwnPropertyDescriptor(window, 'location');
    dispatchSpy = vi.spyOn(window, 'dispatchEvent');

    mockAxiosInstance = {
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn((_fulfilled, rejected) => { responseRejectedHandler = rejected; }) }
      },
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn()
    };

    vi.mocked(axios.create).mockReturnValue(mockAxiosInstance);

    Object.defineProperty(window, 'location', {
      value: { pathname: '/dashboard', assign: vi.fn() },
      configurable: true
    });
    localStorage.setItem('token', 'some-token');
    localStorage.setItem('eco_user', JSON.stringify({ name: 'Test' }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'location', originalLocation);
    localStorage.clear();
  });

  it('clears session, dispatches eco:auth-expired, and redirects on 401 outside auth pages', async () => {
    await import('../utils/api.js');

    expect(responseRejectedHandler).toBeDefined();
    await expect(responseRejectedHandler({ response: { status: 401 } })).rejects.toBeDefined();

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('eco_user')).toBeNull();
    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'eco:auth-expired' })
    );
    expect(window.location.assign).toHaveBeenCalledWith('/login');
  });

  it('does not redirect when on an auth page', async () => {
    Object.defineProperty(window, 'location', {
      value: { pathname: '/login', assign: vi.fn() },
      configurable: true
    });
    localStorage.setItem('token', 'some-token');

    await import('../utils/api.js');

    await expect(responseRejectedHandler({ response: { status: 401 } })).rejects.toBeDefined();

    expect(window.location.assign).not.toHaveBeenCalled();
  });

  it('does not clear session on non-401 errors', async () => {
    await import('../utils/api.js');

    await expect(responseRejectedHandler({ response: { status: 500 } })).rejects.toBeDefined();

    expect(localStorage.getItem('token')).toBe('some-token');
    expect(window.location.assign).not.toHaveBeenCalled();
  });
});
