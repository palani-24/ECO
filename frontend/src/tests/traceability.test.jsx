import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

vi.mock('../utils/api', () => ({
  default: { get: vi.fn() }
}));

vi.mock('react-router-dom', () => {
  const actual = vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    Link: ({ children, to }) => React.createElement('a', { href: to }, children)
  };
});

import api from '../utils/api';
import RecyclingJourneyModal from '../components/RecyclingJourneyModal.jsx';

const mockGet = vi.mocked(api.get);

describe('RecyclingJourneyModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders null when closed', () => {
    const { container } = render(<RecyclingJourneyModal isOpen={false} onClose={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows empty state with "No recycling batches to trace yet" when no data', async () => {
    mockGet.mockResolvedValue({ data: { success: true, data: [], notice: 'No completed pickups are available to trace yet.' } });

    render(<RecyclingJourneyModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/No recycling batches to trace yet/i)).toBeInTheDocument();
    });
  });

  it('marks downstream stages as pending instead of inventing outcomes', async () => {
    mockGet.mockResolvedValue({
      data: {
        success: true,
        notice: 'Downstream processing stages are shown as pending until verified partner records are connected.',
        data: [{
          batchId: 'BATCH-PLASTIC-2026-12',
          category: 'Plastic',
          collectedTons: 0.5,
          sourceWards: ['Coimbatore'],
          stages: [
            { stage: 'Doorstep Collection', status: 'completed', badge: '5 kg recorded' },
            { stage: 'Material Recovery Facility (MRF)', status: 'pending', badge: 'Not yet traced' },
            { stage: 'Reprocessing & Manufacturing', status: 'pending', badge: 'Not yet traced' },
            { stage: 'Upcycled Product in EcoStore', status: 'pending', badge: 'Not yet traced' }
          ],
          upcycledProductsCount: 0,
          carbonOffsetKg: 9
        }]
      }
    });

    render(<RecyclingJourneyModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      const plasticElements = screen.getAllByText(/Plastic/i);
      expect(plasticElements.length).toBeGreaterThan(0);
    });

    // Only the first stage is completed; downstream stages remain pending
    const notTracedText = screen.getAllByText(/Not yet traced/i);
    expect(notTracedText.length).toBeGreaterThanOrEqual(3);

    // No fabricated upcycled products count - shows 0
    await waitFor(() => {
      expect(screen.getByText(/0 Goods/i)).toBeInTheDocument();
    });
  });
});
