import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

vi.mock('../utils/api', () => ({
  default: { get: vi.fn() }
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { _id: 'u-me', name: 'Kavya', points: 620, role: 'user' },
    loading: false
  })
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));
vi.mock('../context/SocketContext', () => ({
  useSocket: () => ({ isConnected: true, realtimeData: null })
}));
vi.mock('../components/UserLayout', () => ({
  default: ({ children }) => React.createElement('div', { 'data-testid': 'user-layout' }, children)
}));

import api from '../utils/api';
import Leaderboard from '../pages/user/Leaderboard.jsx';

const mockGet = vi.mocked(api.get);

const renderPage = () => render(React.createElement(MemoryRouter, null, React.createElement(Leaderboard)));

describe('Leaderboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows honest empty states and never renders fabricated fallback citizens or societies', async () => {
    mockGet.mockResolvedValue({ data: { success: true, data: [] } });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText(/No verified leaderboard entries yet/i)).toBeInTheDocument();
    });

    expect(screen.queryByText(/Ananya Sharma/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Vikram Singh/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /City & Locality Arena/i }));

    await waitFor(() => {
      expect(screen.getByText(/No completed city recycling records yet/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Metro Heights Eco Society/i)).not.toBeInTheDocument();
  });

  it('renders real rankings, rank-up target, locality standings, and live milestone progress', async () => {
    mockGet.mockImplementation((url) => {
      if (url === '/user/leaderboard') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              { _id: 'u-top', rank: 1, name: 'Arun Kumar', points: 1200, recycledKg: 60.5, tier: 'Planet Saver', badge: '🏆 Gold Recycler' },
              { _id: 'u-me', rank: 2, name: 'Kavya', points: 620, recycledKg: 18.0, tier: 'Green Warrior', badge: '🌿 Eco Leader', isCurrentUser: true }
            ]
          }
        });
      }
      if (url === '/advanced/leaderboard/locality') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              { rank: 1, name: 'Coimbatore', city: 'Coimbatore', totalWasteKg: 420, co2SavedTons: 0.8, activeCitizens: 12, badge: 'Green Champion Zone' }
            ]
          }
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText(/Arun Kumar/i).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText(/581 EcoPoints/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Green Warrior/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /City & Locality Arena/i }));
    await waitFor(() => {
      expect(screen.getByText(/Coimbatore/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Leagues & Milestones/i }));
    await waitFor(() => {
      expect(screen.getByText(/First 100 EcoPoints/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/500 Points Warrior/i)).toBeInTheDocument();
  });
});
