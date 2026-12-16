import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LangProvider } from '@/lib/i18n';
import GuestJoinPage from '@/pages/GuestJoinPage';

const mockClaimGuestSession = vi.fn();
vi.mock('@/lib/guestSession', () => ({
  claimGuestSession: (...args) => mockClaimGuestSession(...args),
}));

function renderAt(search) {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[`/guest/join${search}`]}>
        <Routes>
          <Route path="/guest/join" element={<GuestJoinPage />} />
          <Route path="/games/quotes/live/:code" element={<p data-testid="room">Room</p>} />
          <Route path="/" element={<p data-testid="home">Home</p>} />
        </Routes>
      </MemoryRouter>
    </LangProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockClaimGuestSession.mockResolvedValue({ guest_username: 'guest' });
});

describe('GuestJoinPage', () => {
  it('claims the token and navigates to a valid live-room route', async () => {
    renderAt('?token=one-time-token&next=%2Fgames%2Fquotes%2Flive%2FABCDEF');

    expect(await screen.findByTestId('room')).toBeInTheDocument();
    expect(mockClaimGuestSession).toHaveBeenCalledWith('one-time-token');
  });

  it('does not follow an external next URL', async () => {
    renderAt('?token=one-time-token&next=https%3A%2F%2Fother.test');

    expect(await screen.findByTestId('home')).toBeInTheDocument();
  });
});