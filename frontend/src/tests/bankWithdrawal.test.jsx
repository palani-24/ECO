import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('../utils/mobileNative', () => ({
  triggerHaptic: vi.fn()
}));
vi.mock('../utils/audioFeedback', () => ({
  soundFx: { playSuccessChime: vi.fn(), playScanBeep: vi.fn() }
}));

import BankWithdrawalModal from '../components/BankWithdrawalModal.jsx';

describe('BankWithdrawalModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not ship fake saved bank accounts and asks for real details', () => {
    render(<BankWithdrawalModal isOpen onClose={vi.fn()} walletCash={500} />);

    expect(screen.queryByText(/State Bank of India/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/304918294921/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Bank Name:')).toBeInTheDocument();
    expect(screen.getByLabelText('IFSC Code:')).toBeInTheDocument();
    expect(screen.getByLabelText('Account Number:')).toBeInTheDocument();
  });

  it('returns an honest pending request instead of claiming an instant transfer', async () => {
    const user = userEvent.setup();
    const onWithdrawalSuccess = vi.fn();
    render(
      <BankWithdrawalModal
        isOpen
        onClose={vi.fn()}
        walletCash={500}
        onWithdrawalSuccess={onWithdrawalSuccess}
      />
    );

    await user.type(screen.getByLabelText('Bank Name:'), 'State Bank of India');
    await user.type(screen.getByLabelText('IFSC Code:'), 'SBIN0001234');
    await user.type(screen.getByLabelText('Account Number:'), '123456789012');
    await user.type(screen.getByLabelText('Confirm Account Number:'), '123456789012');
    await user.type(screen.getByLabelText('Account Holder Name:'), 'Test Citizen');
    await user.type(screen.getByLabelText(/Enter Amount to Withdraw/i), '200');

    await user.click(screen.getByRole('button', { name: /Submit ₹200 request/i }));

    await waitFor(() => {
      expect(screen.getByText(/Withdrawal Request Submitted/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    expect(screen.getByText(/Pending finance review/i)).toBeInTheDocument();
    expect(screen.queryByText(/Direct Bank Credit Completed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Bank UTR Reference/i)).not.toBeInTheDocument();

    expect(onWithdrawalSuccess).toHaveBeenCalledTimes(1);
    expect(onWithdrawalSuccess.mock.calls[0][0].receipt.status).toBe('Pending review');
    expect(onWithdrawalSuccess.mock.calls[0][0].receipt.utr).toBeNull();
  });

  it('blocks submission when the account numbers do not match', async () => {
    const user = userEvent.setup();
    const onWithdrawalSuccess = vi.fn();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    render(
      <BankWithdrawalModal
        isOpen
        onClose={vi.fn()}
        walletCash={500}
        onWithdrawalSuccess={onWithdrawalSuccess}
      />
    );

    await user.type(screen.getByLabelText('Bank Name:'), 'Test Bank');
    await user.type(screen.getByLabelText('IFSC Code:'), 'TEST0001234');
    await user.type(screen.getByLabelText('Account Number:'), '123456789012');
    await user.type(screen.getByLabelText('Confirm Account Number:'), '999999999999');
    await user.type(screen.getByLabelText('Account Holder Name:'), 'Test Citizen');
    await user.type(screen.getByLabelText(/Enter Amount to Withdraw/i), '200');

    await user.click(screen.getByRole('button', { name: /Submit ₹200 request/i }));

    expect(alertSpy).toHaveBeenCalledWith('Bank account numbers do not match!');
    expect(onWithdrawalSuccess).not.toHaveBeenCalled();
    expect(screen.queryByText(/Withdrawal Request Submitted/i)).not.toBeInTheDocument();
  });
});
