import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'user1', email: 'citizen@example.com', name: 'Citizen' }, loading: false })
}));
vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() })
}));
vi.mock('../utils/mobileNative', () => ({
  triggerHaptic: vi.fn()
}));

vi.mock('../utils/api', () => ({
  default: { post: vi.fn() }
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
import UPIPayoutModal from '../components/UPIPayoutModal.jsx';

const mockPost = vi.mocked(api.post);

describe('UPIPayoutModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPost.mockResolvedValue({
      data: {
        success: true,
        data: { _id: 'PAY123', status: 'pending', amountInRupees: 250, upiId: 'citizen@okaxis', pointsRedeemed: 500 },
        updatedPoints: 500
      }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders null when closed', () => {
    const { container } = render(<UPIPayoutModal isOpen={false} onClose={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows the payout form with pending-review language after server response', async () => {
    const user = await userEvent.setup();
    render(<UPIPayoutModal isOpen={true} onClose={vi.fn()} userPoints={1000} />);

    // Initially shows the request form, not the result screen
    expect(screen.getByPlaceholderText(/e\.g\. 9876543210@paytm, user@oksbi/)).toBeInTheDocument();

    const upiInput = screen.getByPlaceholderText(/e\.g\. 9876543210@paytm, user@oksbi/);
    await user.clear(upiInput);
    await user.type(upiInput, 'citizen@okaxis');

    const pointsButton = screen.getByRole('button', { name: /₹100/i });
    fireEvent.click(pointsButton);

    const submitButton = screen.getByRole('button', { name: /Secure Cashout/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith(
        '/advanced/wallet/payout-upi',
        { upiId: 'citizen@okaxis', points: 400 }
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/Payout Request Pending Review/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Direct Bank Credit Completed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/NPCI Transaction ID/i)).not.toBeInTheDocument();
    const pendingText = screen.getAllByText(/pending/i);
    expect(pendingText.length).toBeGreaterThanOrEqual(1);
  });

  it('rejects invalid UPI ID format without calling the API', async () => {
    const user = await userEvent.setup();
    render(<UPIPayoutModal isOpen={true} onClose={vi.fn()} userPoints={1000} />);

    const upiInput = screen.getByPlaceholderText(/e\.g\. 9876543210@paytm, user@oksbi/);
    await user.clear(upiInput);
    await user.type(upiInput, 'not-valid');

    const submitButton = screen.getByRole('button', { name: /Secure Cashout/i });
    fireEvent.click(submitButton);

    // Invalid UPI ID should not reach the API
    await new Promise((r) => setTimeout(r, 100));
    expect(mockPost).not.toHaveBeenCalled();
  });
});
