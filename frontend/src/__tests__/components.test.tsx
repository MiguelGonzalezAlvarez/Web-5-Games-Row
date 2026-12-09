import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HaircutCounter from '../components/haircut/HaircutCounter';
import MatchPredictor from '../components/predictor/MatchPredictor';
import { api } from '../utils/api';

vi.mock('../utils/api', () => ({
  api: {
    getChallengeStatus: vi.fn(),
    getNextMatch: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);

describe('HaircutCounter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', async () => {
    mockedApi.getChallengeStatus.mockImplementation(
      () => new Promise(() => {})
    );

    render(<HaircutCounter />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders challenge data when loaded', async () => {
    mockedApi.getChallengeStatus.mockResolvedValue({
      days_since_start: 500,
      current_streak: 3,
      target_streak: 5,
      is_challenge_complete: false,
      motivational_message: 'Three wins! The end is near!',
      next_match_date: '2026-03-15T15:00:00Z',
      next_match_home_team: 'Manchester United',
      next_match_away_team: 'Aston Villa',
    });

    render(<HaircutCounter />);

    await waitFor(() => {
      expect(screen.getByText('500')).toBeInTheDocument();
    });
  });

  it('renders error state on failure', async () => {
    mockedApi.getChallengeStatus.mockRejectedValue(new Error('Network error'));

    render(<HaircutCounter />);

    await waitFor(() => {
      expect(screen.getByText(/unable to load challenge/i)).toBeInTheDocument();
    });
  });
});

describe('MatchPredictor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedApi.getNextMatch.mockResolvedValue({
      match_id: 101,
      utc_date: '2026-03-15T15:00:00Z',
      home_team: 'Manchester United',
      away_team: 'Aston Villa',
    });
  });

  it('renders match predictor', async () => {
    render(<MatchPredictor />);
    await waitFor(() => {
      expect(screen.getByText(/match predictor/i)).toBeInTheDocument();
    });
  });

  it('renders team names', async () => {
    render(<MatchPredictor />);
    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
      expect(screen.getByText('Aston Villa')).toBeInTheDocument();
    });
  });

  it('renders score inputs', async () => {
    render(<MatchPredictor />);
    await waitFor(() => {
      const inputs = screen.getAllByRole('spinbutton');
      expect(inputs).toHaveLength(2);
    });
  });

  it('updates score when buttons are clicked', async () => {
    const user = userEvent.setup();
    render(<MatchPredictor />);

    await waitFor(() => {
      expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    });

    const buttons = screen.getAllByRole('button');
    // Score stepper buttons: decrementHome, incrementHome, decrementAway, incrementAway, submit
    await user.click(buttons[1]);

    const inputs = screen.getAllByRole('spinbutton');
    expect(inputs[0]).toHaveValue(3);
  });

  it('submits prediction', async () => {
    const user = userEvent.setup();
    render(<MatchPredictor />);

    const submitButton = await screen.findByRole('button', { name: /submit prediction/i });
    await user.click(submitButton);

    expect(screen.getByText(/your prediction/i)).toBeInTheDocument();
  });
});
