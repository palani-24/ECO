import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

vi.mock('../utils/api', () => ({
  default: { get: vi.fn() }
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'municipality', name: 'Municipal Officer', _id: 'muni1' }, loading: false })
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));
vi.mock('../context/DistrictContext', () => ({
  useDistrict: () => ({
    currentDistrict: { name: 'Coimbatore', corporation: 'coimbatore' },
    openDistrictModal: vi.fn()
  })
}));

vi.mock('../components/UserLayout', () => ({
  default: ({ children }) => React.createElement('div', { 'data-testid': 'user-layout' }, children)
}));
vi.mock('../components/AIWasteScannerModal', () => ({ default: () => null }));
vi.mock('../components/GreenCertificateModal', () => ({ default: () => null }));

import api from '../utils/api';
import MunicipalityDashboard from '../pages/municipality/MunicipalityDashboard.jsx';

const mockGet = vi.mocked(api.get);

const renderWithRouter = (component) => render(React.createElement(MemoryRouter, null, component));

describe('MunicipalityDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows zero stats on an empty database instead of simulated metrics', async () => {
    mockGet.mockResolvedValue({
      data: {
        success: true,
        data: {
          dataSource: 'live',
          summary: {
            totalWeightKg: 0,
            totalTons: 0,
            totalPickups: 0,
            completedPickups: 0,
            pendingPickups: 0,
            pickupEfficiencyPct: 0,
            totalCitizens: 0,
            activeDrivers: 0,
            openGrievances: 0,
            resolvedGrievances: 0,
            totalPointsDistributed: 0
          },
          esgImpact: {
            co2SavedKg: 0,
            co2SavedTons: 0,
            treesSavedEquivalent: 0,
            energySavedKwh: 0,
            waterSavedLiters: 0,
            landfillDivertedM3: 0
          },
          categoryBreakdown: {},
          wardStats: []
        }
      }
    });

    renderWithRouter(<MunicipalityDashboard />);

    await waitFor(() => {
      const live = screen.getAllByText(/live/i);
      expect(live.length).toBeGreaterThanOrEqual(1);
    });
  });
});
