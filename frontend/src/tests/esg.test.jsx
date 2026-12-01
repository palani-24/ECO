import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';

vi.mock('../utils/api', () => ({
  default: { get: vi.fn() }
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'user1', name: 'Test User', email: 'test@example.com', jurisdiction: null }, loading: false })
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));
vi.mock('../context/DistrictContext', () => ({
  useDistrict: () => ({ currentDistrict: 'coimbatore', openDistrictModal: vi.fn() })
}));

import api from '../utils/api';
import ESGCorporatePortal from '../pages/user/ESGCorporatePortal.jsx';

const mockGet = vi.mocked(api.get);

const renderWithRouter = (component) => render(React.createElement(MemoryRouter, null, component));

describe('ESGCorporatePortal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows zeros and "No data" instead of fabricated ESG metrics when no data', async () => {
    mockGet.mockRejectedValue(new Error('No ESG data'));

    renderWithRouter(<ESGCorporatePortal />);

    await waitFor(() => {
      expect(screen.getByText(/No data/i)).toBeInTheDocument();
    });
    const notVerified = screen.getAllByText(/No verified data recorded/i);
    expect(notVerified.length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/5840\.5/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/98\.4%/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/9\.80 MT/i)).not.toBeInTheDocument();
  });

  it('shows real ESG data from the server when available', async () => {
    mockGet.mockResolvedValue({
      data: {
        success: true,
        data: {
          organizationName: 'Test City Corporation',
          totalRecycledKg: 1500,
          totalTons: 1.5,
          co2OffsetTons: 2.7,
          treesSavedCount: 45,
          waterConservedLiters: 22500,
          cleanEnergyKwh: 3750,
          landfillDiversionRate: '100%',
          circularityIndex: '60/100',
          esgComplianceScore: '60/100 (EcoReward verified)',
          scopeEmissions: {
            scope1Direct: '0.00 MT CO2e (Zero Landfill)',
            scope2Indirect: '0.00 MT CO2e (No grid data recorded)',
            scope3Avoided: '2.70 MT CO2e (Recycled Material Offset)'
          },
          monthlyData: [],
          sdgGoals: []
        }
      }
    });

    renderWithRouter(<ESGCorporatePortal />);

    await waitFor(() => {
      const tons = screen.getAllByText(/2\.7/i);
      expect(tons.length).toBeGreaterThanOrEqual(1);
      const diversion = screen.getAllByText(/100%/i);
      expect(diversion.length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText(/5840\.5/i)).not.toBeInTheDocument();
  });
});
