import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      gcTime: 0,
    },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      {children}
    </BrowserRouter>
  </QueryClientProvider>
);

import HaircutCounter from '../components/haircut/HaircutCounter';
import MatchPredictor from '../components/predictor/MatchPredictor';
import LeagueTable from '../components/premier-league/LeagueTable';
import ManchesterMatches from '../components/premier-league/ManchesterMatches';
import HistoricalStats from '../components/premier-league/HistoricalStats';
import { api } from '../utils/api';

vi.mock('../utils/api', () => ({
  api: {
    getChallengeStatus: vi.fn(),
    getStandings: vi.fn(),
    getProviders: vi.fn(),
    getManchesterUnitedMatches: vi.fn(),
    getMatches: vi.fn(),
    getNextMatch: vi.fn(),
    getHistoricalStreaks: vi.fn(),
  },
}));

vi.mock('../utils/websocket', () => ({
  useWebSocket: vi.fn(() => ({
    isConnected: false,
    lastMessage: null,
    sendMessage: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  })),
  useChallengeUpdates: vi.fn(),
  useMatchUpdates: vi.fn(),
  useStandingsUpdates: vi.fn(),
}));

const mockedApi = vi.mocked(api);

describe('HaircutCounter Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', async () => {
    mockedApi.getChallengeStatus.mockImplementation(
      () => new Promise(() => {})
    );

    render(<HaircutCounter />, { wrapper });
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

    render(<HaircutCounter />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText('500')).toBeInTheDocument();
    });
  });

  it('renders error state on failure', async () => {
    mockedApi.getChallengeStatus.mockRejectedValue(new Error('Network error'));

    render(<HaircutCounter />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText(/unable to load challenge/i)).toBeInTheDocument();
    });
  });

  it('displays motivational message', async () => {
    mockedApi.getChallengeStatus.mockResolvedValue({
      days_since_start: 100,
      current_streak: 2,
      target_streak: 5,
      is_challenge_complete: false,
      motivational_message: 'Two in a row!',
      next_match_date: null,
      next_match_home_team: null,
      next_match_away_team: null,
    });

    render(<HaircutCounter />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText(/two in a row/i)).toBeInTheDocument();
    });
  });
});

describe('LeagueTable Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    mockedApi.getProviders.mockResolvedValue({
      providers: [],
      current_provider: 'demo',
    });
  });

  it('renders loading state', async () => {
    mockedApi.getStandings.mockImplementation(() => new Promise(() => {}));

    render(<LeagueTable />, { wrapper });
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders standings data', async () => {
    mockedApi.getStandings.mockResolvedValue([
      {
        position: 1,
        team_id: 1,
        team_name: 'Arsenal',
        team_short_name: 'ARS',
        team_crest: 'https://example.com/crest.png',
        played_games: 25,
        won: 18,
        draw: 5,
        lost: 2,
        points: 59,
        goals_for: 60,
        goals_against: 25,
        goal_difference: 35,
        form: 'WWWDLW'
      },
      {
        position: 2,
        team_id: 66,
        team_name: 'Manchester United',
        team_short_name: 'MUN',
        team_crest: 'https://example.com/mun.png',
        played_games: 25,
        won: 15,
        draw: 5,
        lost: 5,
        points: 50,
        goals_for: 45,
        goals_against: 30,
        goal_difference: 15,
        form: 'WLWWL'
      }
    ]);

    render(<LeagueTable />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText('ARS')).toBeInTheDocument();
      expect(screen.getByText('MUN')).toBeInTheDocument();
    });
  });

  it('highlights Manchester United', async () => {
    mockedApi.getStandings.mockResolvedValue([
      {
        position: 4,
        team_id: 66,
        team_name: 'Manchester United',
        team_short_name: 'MUN',
        team_crest: 'https://example.com/mun.png',
        played_games: 25,
        won: 15,
        draw: 5,
        lost: 5,
        points: 50,
        goals_for: 45,
        goals_against: 30,
        goal_difference: 15,
        form: 'WLWWL'
      }
    ]);

    render(<LeagueTable />, { wrapper });

    await waitFor(() => {
      const muRow = screen.getByText('MUN').closest('tr');
      expect(muRow?.className).toMatch(/highlight/i);
    });
  });
});

describe('MatchPredictor Component', () => {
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
    render(<MatchPredictor />, { wrapper });
    await waitFor(() => {
      expect(screen.getByText(/match predictor/i)).toBeInTheDocument();
    });
  });

  it('renders team names', async () => {
    render(<MatchPredictor />, { wrapper });
    await waitFor(() => {
      expect(screen.getByText('Manchester United')).toBeInTheDocument();
      expect(screen.getByText('Aston Villa')).toBeInTheDocument();
    });
  });

  it('renders score inputs', async () => {
    render(<MatchPredictor />, { wrapper });
    await waitFor(() => {
      const inputs = screen.getAllByRole('spinbutton');
      expect(inputs).toHaveLength(2);
    });
  });

  it('updates home score when plus button clicked', async () => {
    const user = userEvent.setup();
    render(<MatchPredictor />, { wrapper });

    await waitFor(() => {
      expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    });

    const buttons = screen.getAllByRole('button');
    await user.click(buttons[1]);

    const inputs = screen.getAllByRole('spinbutton');
    expect(inputs[0]).toHaveValue(3);
  });

  it('updates away score when minus button clicked', async () => {
    const user = userEvent.setup();
    render(<MatchPredictor />, { wrapper });

    await waitFor(() => {
      expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    });

    const buttons = screen.getAllByRole('button');
    await user.click(buttons[2]);

    const inputs = screen.getAllByRole('spinbutton');
    expect(inputs[1]).toHaveValue(0);
  });

  it('submits prediction', async () => {
    const user = userEvent.setup();
    render(<MatchPredictor />, { wrapper });

    const submitButton = await screen.findByRole('button', { name: /submit prediction/i });
    await user.click(submitButton);

    expect(screen.getByText(/your prediction/i)).toBeInTheDocument();
  });

  it('allows changing prediction after submit', async () => {
    const user = userEvent.setup();
    render(<MatchPredictor />, { wrapper });

    const submitButton = await screen.findByRole('button', { name: /submit prediction/i });
    await user.click(submitButton);

    const changeButton = await screen.findByRole('button', { name: /change prediction/i });
    await user.click(changeButton);

    expect(await screen.findByRole('button', { name: /submit prediction/i })).toBeInTheDocument();
  });
});

describe('ManchesterMatches Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  it('renders loading state', async () => {
    mockedApi.getManchesterUnitedMatches.mockImplementation(() => new Promise(() => {}));

    render(<ManchesterMatches />, { wrapper });
    expect(screen.getByText(/recent matches/i)).toBeInTheDocument();
  });

  it('renders match data', async () => {
    mockedApi.getManchesterUnitedMatches.mockResolvedValue([
      {
        match_id: 1,
        utc_date: '2026-03-10T15:00:00Z',
        status: 'FINISHED',
        matchday: 29,
        home_team: 'Manchester United',
        home_team_short: 'MUN',
        home_team_crest: 'https://example.com/mun.png',
        away_team: 'Arsenal',
        away_team_short: 'ARS',
        away_team_crest: 'https://example.com/ars.png',
        home_score: 2,
        away_score: 1,
        is_manchester_united: true
      }
    ]);

    render(<ManchesterMatches />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText('MUN')).toBeInTheDocument();
      expect(screen.getByText('ARS')).toBeInTheDocument();
    });
  });
});

describe('HistoricalStats Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedApi.getHistoricalStreaks.mockResolvedValue({
      longest_streak: 4,
      total_streaks: 12,
      streaks_of_3_or_more: 3,
      top_streaks: [],
    });
  });

  it('renders historical stats', () => {
    render(<HistoricalStats />, { wrapper });
    expect(screen.getByText(/historical streaks/i)).toBeInTheDocument();
  });

  it('renders stats after loading', async () => {
    render(<HistoricalStats />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText('4')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
    });
  });
});

describe('Error Handling', () => {
  it('handles API errors gracefully', async () => {
    mockedApi.getChallengeStatus.mockRejectedValue(new Error('API Error'));

    render(<HaircutCounter />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText(/unable to load challenge/i)).toBeInTheDocument();
    });
  });
});

describe('Component Interactions', () => {
  it('multiple components can render together', async () => {
    mockedApi.getChallengeStatus.mockResolvedValue({
      days_since_start: 500,
      current_streak: 3,
      target_streak: 5,
      is_challenge_complete: false,
      motivational_message: 'Test message',
      next_match_date: null,
      next_match_home_team: null,
      next_match_away_team: null,
    });

    mockedApi.getManchesterUnitedMatches.mockResolvedValue([]);

    const { rerender } = render(<HaircutCounter />, { wrapper });

    await waitFor(() => {
      expect(screen.getByText('500')).toBeInTheDocument();
    });

    rerender(<ManchesterMatches />);

    await waitFor(() => {
      expect(screen.getByText(/recent matches/i)).toBeInTheDocument();
    });
  });
});
