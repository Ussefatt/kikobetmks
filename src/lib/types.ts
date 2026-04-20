// ═══════════════════════════════════════════
// FakeBet v2 — Full Type System
// ═══════════════════════════════════════════

export type SocialProfile = 'low' | 'medium' | 'high';
export type EventSport = 'Football' | 'Basketball' | 'Tennis';
export type MatchStatus = 'upcoming' | 'live' | 'finished';

export interface Goals {
  daily: number | null;
  weekly: number | null;
  monthly: number | null;
}

// ── Players ──

export interface PlayerTendency {
  shotsPerGame: number;       // avg shots per game (football)
  shotsOnTargetPct: number;   // % of shots on target
  foulsPerGame: number;       // avg fouls committed
  cardChance: number;         // chance of yellow per game (0-1)
  goalsPer90: number;         // expected goals per 90 min
  assistsPer90: number;       // expected assists per 90 min
  pointsPerGame?: number;     // basketball
  reboundsPerGame?: number;
  assistsPerGameBball?: number;
  acesPerMatch?: number;      // tennis
}

export interface PlayerGameLog {
  day: number;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  foulsCommitted: number;
  foulsSuffered: number;
  yellowCards: number;
  redCards: number;
  // basketball specific
  points?: number;
  rebounds?: number;
  bballAssists?: number;
  // tennis specific
  aces?: number;
  doubleFaults?: number;
}

export interface Player {
  id: string;
  name: string;
  number: number;
  position: string;
  tendency: PlayerTendency;
  gameLogs: PlayerGameLog[];
}

// ── Teams ──

export type Manager = {
  id: string;
  name: string;
  aggression: number; // 0 to 1, higher chance to complain/be carded
};

export type Team = {
  id: string;
  name: string;
  strength: number; // 0-100
  players: Player[];
  manager?: Manager; // Newly added
};

// ── Match Results ──

export type FootballHalfResult = {
  homeGoals: number;
  awayGoals: number;
  homeCorners: number;
  awayCorners: number;
  homeCards?: number; // Added
  awayCards?: number; // Added
};

export interface TimelineEvent {
  minute: number;
  type: 'goal' | 'yellow_card' | 'red_card' | 'shot' | 'corner' | 'assist';
  teamId: string;
  playerId?: string;
  detail?: string;
}

export interface DetailedMatchResult {
  homeScore: number;
  awayScore: number;
  winner: 'home' | 'away' | 'draw';
  firstHalf: FootballHalfResult;
  secondHalf: FootballHalfResult;
  totalCorners: number;
  homeCorners: number;
  awayCorners: number;
  totalCards: number; // Added total match cards
  managerCarded?: { home: false | 'Yellow' | 'Red'; away: false | 'Yellow' | 'Red' }; // Added
  playerStats: Record<string, PlayerGameLog>; // playerId -> stats
  timeline: TimelineEvent[];
  // basketball
  quarters?: number[];         // [q1home, q1away, q2home, q2away, ...]
  // tennis
  sets?: [number, number][];   // [[6,3],[4,6],[7,5]]
  totalGames?: number;
  penalties?: { homeScore: number; awayScore: number; winner: 'home' | 'away' };
}

// ── Markets ──

export type MarketCategory = 
  | 'match_result' | 'goals' | 'half_time' | 'corners' | 'team_shots' | 'match_cards' | 'manager_cards'
  | 'player_goals' | 'player_shots' | 'player_cards' | 'player_fouls' | 'player_assists'
  | 'points' | 'quarters' | 'player_points' | 'player_rebounds' | 'player_bball_assists'
  | 'sets' | 'games' | 'aces';

export interface MarketOutcome {
  id: string;
  label: string;
  odds: number;
  boosted?: boolean;
  originalOdds?: number;
}

export interface Market {
  id: string;
  eventId: string;
  category: MarketCategory;
  name: string;
  sport: EventSport;
  outcomes: MarketOutcome[];
  // For player markets
  playerId?: string;
  playerName?: string;
  playerTeam?: 'home' | 'away';
}

// ── Betting ──

export interface BetSelection {
  eventId: string;
  marketId: string;
  outcomeId: string;
  marketName: string;
  outcomeLabel: string;
  odds: number;
  originalOdds?: number;
  matchInfo: string;
  status?: 'pending' | 'won' | 'lost';
  missReason?: string;
}

export interface Bet {
  id: string;
  selections: BetSelection[];
  isMultiple: boolean;
  totalOdds: number;
  stake: number;
  status: 'pending' | 'won' | 'lost';
  placedOnDay: number;
  placedAtHour: number;
  payout?: number;
  bonusPct?: number;
}

export type OutrightBet = {
  id: string;
  targetId: string; // Team ID
  targetName?: string; // Team Name
  category: 'points_in_first_half' | 'points_in_total' | 'wins_in_total';
  threshold: number; // e.g., 30 pts
  odds: number;
  stake: number;
  placedOnDay: number;
  status: 'pending' | 'won' | 'lost';
};

// ── Match Events ──

export interface BettingOdds {
  home: number;
  draw?: number;
  away: number;
}

export interface LiveResult {
  homeScore: number;
  awayScore: number;
  minute: number;  // e.g. 45 for halftime
}

export interface MatchEvent {
  id: string;
  sport: EventSport;
  competition?: string;
  day: number;
  kickoffHour: number;
  status: MatchStatus;
  homeTeam: Team;
  awayTeam: Team;
  odds: BettingOdds;
  markets: Market[];
  result?: DetailedMatchResult;
  liveResult?: LiveResult;
  isKnockout?: boolean;
  leg?: 1 | 2;
  tieId?: string;
  nextTieId?: string;
  firstLegScore?: { home: number; away: number };
}

// ── Promotions ──

export interface OddsBoost {
  id: string;
  usedToday: boolean;
  boostPct: number;   // e.g. 15 for 15%
}

// ── Premium ──

export interface PremiumState {
  isActive: boolean;
  costPercent: number;
  joinedOnDay?: number;
}

export interface PremiumTip {
  id: string;
  eventId: string;
  text: string;
  recommendedBet: string;
  confidence: number;
}

// ── App State ──

export interface AppState {
  isSetupComplete: boolean;
  currentDay: number;
  currentHour: number;       // 10-23, the simulated clock
  bankroll: number;
  startingBankroll: number;
  startOfDayBankroll: number;
  startOfWeekBankroll: number;
  profile: SocialProfile;
  goals: Goals;
  selfExcluded: boolean;
  premium: PremiumState;
  favoriteTeams: string[];
  
  // Betting
  activeBets: Bet[];
  betHistory: Bet[];
  betSlip: BetSelection[];
  
  // Events & Season
  todaysEvents: MatchEvent[];
  pastEvents: MatchEvent[];
  seasonSchedule: any[]; // ScheduledMatch[]
  outrightBets: OutrightBet[];
  
  // Promotions
  oddsBoost: OddsBoost;
  
  // Player registry (persistent across days)
  playerRegistry: Record<string, Player>;
  
  // Auto Popup Tracking
  autoLiveEventId: string | null;
  
  // Actions
  setupGame: (bankroll: number, profile: SocialProfile, goals: Goals, selfExcluded: boolean, favoriteTeams: string[]) => void;
  advanceHour: () => void;
  advanceToNextKickoff: () => void;
  advanceDay: () => void;
  clearAutoLiveEvent: () => void;
  addToSlip: (selection: BetSelection) => void;
  removeFromSlip: (outcomeId: string) => void;
  clearSlip: () => void;
  placeBet: (stake: number) => void;
  deposit: (amount: number) => void;
  useOddsBoost: (outcomeId: string, marketId: string) => void;
  joinPremium: (costPercent: number) => void;
  cancelPremium: () => void;
  placeOutrightBet: (betData: Omit<OutrightBet, 'id'|'placedOnDay'|'status'>) => void;
  resetApp: () => void;
}
