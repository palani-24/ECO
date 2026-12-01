import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

vi.mock('../utils/api', () => ({
  default: { get: vi.fn() }
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'user1', name: 'Test User', email: 'test@example.com' }, loading: false })
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));

import api from '../utils/api';
import CarbonCertificateModal from '../components/CarbonCertificateModal.jsx';

const mockGet = vi.mocked(api.get);

describe('CarbonCertificateModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders null when closed', () => {
    const { container } = render(<CarbonCertificateModal isOpen={false} onClose={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows "Not issued" when no certificate data is available', async () => {
    mockGet.mockRejectedValue(new Error('No certificate'));

    render(<CarbonCertificateModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      const notIssued = screen.getAllByText(/Not issued/i);
      expect(notIssued.length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/ECO-CERT-/i)).not.toBeInTheDocument();
  });

  it('shows "No verified recycling records" notice when recycledKg is zero', async () => {
    mockGet.mockResolvedValue({
      data: {
        success: true,
        data: {
          certificateId: 'ECO-CERT-ABCD1234',
          userName: 'Test User',
          recycledKg: 0,
          co2SavedKg: 0,
          treesEquivalent: 0,
          issuedDate: 'December 1, 2026',
          signatureTitle: 'System-generated impact summary'
        }
      }
    });

    render(<CarbonCertificateModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/No verified recycling records are available yet/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/No Data/i)).toBeInTheDocument();
  });

  it('shows real certificate data when available', async () => {
    mockGet.mockResolvedValue({
      data: {
        success: true,
        data: {
          certificateId: 'ECO-CERT-ABCD1234',
          userName: 'Test User',
          recycledKg: 10,
          co2SavedKg: 18,
          treesEquivalent: 1,
          issuedDate: 'December 1, 2026',
          signatureTitle: 'Chief Sustainability Officer, EcoReward'
        }
      }
    });

    render(<CarbonCertificateModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/ECO-CERT-ABCD1234/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/18 kg/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Collection/i)).toBeInTheDocument();
  });
});
