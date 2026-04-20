// ═══════════════════════════════════════════
// FakeBet v2 — Event & Player Generator
// ═══════════════════════════════════════════

import type { MatchEvent, Team, Player, PlayerTendency, PlayerGameLog, DetailedMatchResult, FootballHalfResult, EventSport, LiveResult, TimelineEvent } from './types';
import type { ScheduledMatch } from './scheduleGenerator';

export const generateId = () => Math.random().toString(36).substring(2, 9);

// Generate a partial "live" score for display while the match is ongoing, derived from the pre-simulated final result
export function generateLiveResult(event: MatchEvent, fullResult: DetailedMatchResult): LiveResult {
  const { sport } = event;

  if (sport === 'Football') {
    return {
      homeScore: fullResult.firstHalf.homeGoals,
      awayScore: fullResult.firstHalf.awayGoals,
      minute: randomInt(35, 55),
    };
  } else if (sport === 'Basketball') {
    const q1h = fullResult.quarters?.[0] || 0;
    const q2h = fullResult.quarters?.[2] || 0;
    const q1a = fullResult.quarters?.[1] || 0;
    const q2a = fullResult.quarters?.[3] || 0;
    return {
      homeScore: q1h + q2h,
      awayScore: q1a + q2a,
      minute: 24, // Half-time
    };
  } else {
    const s1h = fullResult.sets?.[0]?.[0] || 0;
    const s1a = fullResult.sets?.[0]?.[1] || 0;
    return {
      homeScore: s1h > s1a ? 1 : 0,
      awayScore: s1a > s1h ? 1 : 0,
      minute: 1, // 1st set
    };
  }
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function poisson(lambda: number): number {
  let L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
}

// ── Name Pools ──

const FIRST_NAMES = ['Lucas', 'Gabriel', 'Miguel', 'Arthur', 'Rafael', 'Davi', 'Pedro', 'Matheus', 'Enzo', 'Bruno', 'Thiago', 'Leonardo', 'Felipe', 'Gustavo', 'Daniel', 'Carlos', 'André', 'Victor', 'Luan', 'Diego', 'Marcos', 'Jonas', 'Samuel', 'Eduardo', 'Caio', 'Igor', 'Niko', 'Sven', 'Jari', 'Kwame', 'Yuki', 'Amir', 'Omar', 'Ivan', 'Piotr', 'Liam', 'Noah', 'Alec', 'Jin', 'Tariq', 'Klopp', 'Pep', 'Carlo'];
const LAST_NAMES = ['da Silva', 'Santos', 'Oliveira', 'Costa', 'Pereira', 'Almeida', 'Ribeiro', 'Ferreira', 'Martins', 'Souza', 'Lima', 'Gomes', 'Rocha', 'Nascimento', 'Araújo', 'Carvalho', 'Moreira', 'Barbosa', 'Nunes', 'Melo', 'Teixeira', 'Vieira', 'Duarte', 'Lopes', 'Pinto', 'Correia', 'Monteiro', 'Berg', 'Müller', 'Petrov', 'Tanaka', 'Al-Farsi', 'Okafor', 'Johansson', 'Novak', 'Chen', 'Park', 'Singh', 'Hassan', 'Williams', 'Guardiola', 'Ancelotti'];

// ── FIXED FOOTBALL TEAMS (best → worst) ──
export const FOOTBALL_TEAMS_FIXED: { name: string; emoji: string; strength: number; id: string }[] = [
  { name: 'Vermelho', emoji: '👹', strength: 92, id: 'fb_vermelho' },
  { name: 'Preto',    emoji: '♣️', strength: 86, id: 'fb_preto' },
  { name: 'Azul',     emoji: '💎', strength: 80, id: 'fb_azul' },
  { name: 'Verde',    emoji: '🐉', strength: 74, id: 'fb_verde' },
  { name: 'Amarelo',  emoji: '👑', strength: 68, id: 'fb_amarelo' },
  { name: 'Roxo',     emoji: '🍇', strength: 62, id: 'fb_roxo' },
  { name: 'Branco',   emoji: '🥛', strength: 56, id: 'fb_branco' },
  { name: 'Marrom',   emoji: '⚒️', strength: 50, id: 'fb_marrom' },
];

export const BASKETBALL_TEAMS_FIXED = [
  { id: 'bb_dia', name: 'Diamond Comets', emoji: '💎', strength: 92 },
  { id: 'bb_neo', name: 'Neon Knights', emoji: '⚡', strength: 86 },
  { id: 'bb_sil', name: 'Silver Wolves', emoji: '🐺', strength: 80 },
  { id: 'bb_gol', name: 'Golden Hawks', emoji: '🦅', strength: 74 },
  { id: 'bb_eme', name: 'Emerald Vipers', emoji: '🐍', strength: 68 },
  { id: 'bb_rub', name: 'Ruby Bulls', emoji: '🐂', strength: 62 },
  { id: 'bb_sap', name: 'Sapphire Dragons', emoji: '🐲', strength: 56 },
  { id: 'bb_ony', name: 'Onyx Spartans', emoji: '🛡️', strength: 50 },
];

export const TENNIS_PLAYERS_FIXED = [
  { id: 'tn_fed', name: 'R. Federer (F)', emoji: '🇨🇭', strength: 92 },
  { id: 'tn_nad', name: 'R. Nadal (F)',   emoji: '🇪🇸', strength: 86 },
  { id: 'tn_djo', name: 'N. Djokovic (F)', emoji: '🇷🇸', strength: 80 },
  { id: 'tn_mur', name: 'A. Murray (F)',  emoji: '🇬🇧', strength: 74 },
  { id: 'tn_alc', name: 'C. Alcaraz (F)', emoji: '🇪🇸', strength: 68 },
  { id: 'tn_sin', name: 'J. Sinner (F)',  emoji: '🇮🇹', strength: 62 },
  { id: 'tn_med', name: 'D. Medvedev (F)', emoji: '🇷🇺', strength: 56 },
  { id: 'tn_zve', name: 'A. Zverev (F)',  emoji: '🇩🇪', strength: 50 },
];

const FOOTBALL_POSITIONS = ['GK', 'CB', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'RW', 'ST', 'ST', 'CB', 'CM', 'ST'];
const BASKETBALL_POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C', 'PG', 'SG', 'SF', 'PF', 'C'];

// ── Player Generation ──

function generatePlayerName(usedNames: Set<string>): string {
  let name: string;
  do {
    name = `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}`;
  } while (usedNames.has(name));
  usedNames.add(name);
  return name;
}

function generateFootballTendency(position: string): PlayerTendency {
  const isGK = position === 'GK';
  const isDef = ['CB', 'LB', 'RB', 'CDM'].includes(position);
  const isMid = ['CM'].includes(position);
  const isAtt = ['LW', 'RW', 'ST'].includes(position);

  return {
    shotsPerGame: isGK ? 0 : isDef ? randomFloat(0.2, 0.8) : isMid ? randomFloat(0.8, 2.5) : randomFloat(1.5, 4.5),
    shotsOnTargetPct: isGK ? 0 : randomFloat(0.25, 0.55),
    foulsPerGame: isGK ? randomFloat(0, 0.3) : isDef ? randomFloat(1.0, 2.5) : randomFloat(0.3, 1.5),
    cardChance: isDef ? randomFloat(0.1, 0.35) : randomFloat(0.02, 0.15),
    goalsPer90: isGK ? 0 : isDef ? randomFloat(0, 0.1) : isMid ? randomFloat(0.05, 0.25) : randomFloat(0.15, 0.6),
    assistsPer90: isGK ? 0 : isDef ? randomFloat(0, 0.08) : isMid ? randomFloat(0.05, 0.3) : randomFloat(0.05, 0.2),
  };
}

function generateBasketballTendency(position: string): PlayerTendency {
  const isCenter = position === 'C';
  const isGuard = ['PG', 'SG'].includes(position);
  return {
    shotsPerGame: 0, shotsOnTargetPct: 0, foulsPerGame: randomFloat(1, 3),
    cardChance: 0, goalsPer90: 0, assistsPer90: 0,
    pointsPerGame: isCenter ? randomFloat(8, 18) : isGuard ? randomFloat(10, 25) : randomFloat(8, 20),
    reboundsPerGame: isCenter ? randomFloat(5, 12) : randomFloat(1, 6),
    assistsPerGameBball: isGuard ? randomFloat(3, 10) : randomFloat(0.5, 4),
  };
}

function generateTennisTendency(): PlayerTendency {
  return {
    shotsPerGame: 0, shotsOnTargetPct: 0, foulsPerGame: 0,
    cardChance: 0, goalsPer90: 0, assistsPer90: 0,
    acesPerMatch: randomFloat(2, 12),
  };
}

export function generatePlayers(sport: EventSport, usedNames: Set<string>): Player[] {
  const count = sport === 'Football' ? 15 : sport === 'Basketball' ? 10 : 1;
  const positions = sport === 'Football' ? FOOTBALL_POSITIONS : sport === 'Basketball' ? BASKETBALL_POSITIONS : ['P'];
  const players: Player[] = [];

  for (let i = 0; i < count; i++) {
    const pos = positions[i] || positions[positions.length - 1];
    players.push({
      id: generateId(),
      name: generatePlayerName(usedNames),
      number: sport === 'Tennis' ? 0 : randomInt(1, 99),
      position: pos,
      tendency: sport === 'Football' ? generateFootballTendency(pos) :
                sport === 'Basketball' ? generateBasketballTendency(pos) :
                generateTennisTendency(),
      gameLogs: [],
    });
  }
  return players;
}

function pickFixedMatchups<T>(fixedList: T[], count: number): { home: T; away: T }[] {
  const shuffled = [...fixedList].sort(() => Math.random() - 0.5);
  const pairs: { home: T; away: T }[] = [];
  for (let i = 0; i < count * 2 && i + 1 < shuffled.length; i += 2) {
    pairs.push({ home: shuffled[i], away: shuffled[i + 1] });
  }
  return pairs;
}

// Removed old pickFootballMatchups in favor of pickFixedMatchups

// ── Odds Calculation ──

function calculateOdds(homeStrength: number, awayStrength: number, hasDraw: boolean) {
  const total = homeStrength + awayStrength;
  let homeProb = homeStrength / total;
  let awayProb = awayStrength / total;
  let drawProb = 0;
  if (hasDraw) {
    const gap = Math.abs(homeProb - awayProb);
    drawProb = Math.max(0.08, 0.3 - gap);
    const remaining = 1 - drawProb;
    homeProb = (homeStrength / total) * remaining;
    awayProb = (awayStrength / total) * remaining;
  }
  const margin = 1.07;
  const h = Math.max(1.05, Number((1 / homeProb / margin).toFixed(2)));
  const a = Math.max(1.05, Number((1 / awayProb / margin).toFixed(2)));
  if (hasDraw) {
    const d = Math.max(1.05, Number((1 / drawProb / margin).toFixed(2)));
    return { home: h, draw: d, away: a };
  }
  return { home: h, away: a };
}


// ── Daily Event Generation ──

// Persistent team rosters (generated once, reused across days)
const _teamPlayers: Record<string, Player[]> = {};

const _teamManagers: Record<string, any> = {};

function getOrCreatePlayersForTeam(teamId: string, sport: EventSport, usedNames: Set<string>, registry: Record<string, Player>): { players: Player[], manager: any } {
  if (_teamPlayers[teamId] && _teamPlayers[teamId].length > 0) {
    return { players: _teamPlayers[teamId], manager: _teamManagers[teamId] };
  }
  const players = generatePlayers(sport, usedNames);
  const manager = { id: `mgr_${teamId}`, name: generatePlayerName(usedNames), aggression: randomFloat(0.1, 0.9) };
  
  _teamPlayers[teamId] = players;
  _teamManagers[teamId] = manager;
  players.forEach(p => { registry[p.id] = p; });
  return { players, manager };
}

export function generateDailyEvents(day: number, schedule: ScheduledMatch[], existingRegistry: Record<string, Player>): { events: MatchEvent[]; updatedRegistry: Record<string, Player> } {
  const events: MatchEvent[] = [];
  const registry = { ...existingRegistry };
  const usedNames = new Set<string>();

  Object.values(registry).forEach(p => usedNames.add(p.name));

  // ── FOOTBALL: Using Schedule ──
  const todaysFootball = schedule.filter(s => s.day === day && s.sport === 'Football');
  
  todaysFootball.forEach((mu, i) => {
    // Determine cutoff hour based on index (distribute between 13:00 to 21:00)
    const hTeam = FOOTBALL_TEAMS_FIXED.find(t => t.id === mu.homeId);
    const aTeam = FOOTBALL_TEAMS_FIXED.find(t => t.id === mu.awayId);
    if(!hTeam || !aTeam) return;

    const { players: homePlayers, manager: homeManager } = getOrCreatePlayersForTeam(mu.homeId, 'Football', usedNames, registry);
    const { players: awayPlayers, manager: awayManager } = getOrCreatePlayersForTeam(mu.awayId, 'Football', usedNames, registry);

    events.push({
      id: mu.id || generateId(),
      sport: 'Football',
      competition: mu.competition,
      day,
      kickoffHour: 13 + i * 2, // Space them out by 2 hours
      status: 'upcoming',
      homeTeam: { id: hTeam.id, name: `${hTeam.emoji} ${hTeam.name}`, strength: hTeam.strength, players: homePlayers, manager: homeManager },
      awayTeam: { id: aTeam.id, name: `${aTeam.emoji} ${aTeam.name}`, strength: aTeam.strength, players: awayPlayers, manager: awayManager },
      odds: calculateOdds(hTeam.strength, aTeam.strength, mu.isKnockout ? !!mu.leg : true),
      markets: [],
      isKnockout: mu.isKnockout,
      leg: mu.leg,
      tieId: mu.tieId,
      nextTieId: mu.nextTieId,
    });
  });

  // ── BASKETBALL & TENNIS: Padding events ──
  // If we have less than 4 events total, let's add some basketball/tennis filler.
  const paddingNeeded = Math.max(1, 5 - todaysFootball.length);
  const otherCount = randomInt(paddingNeeded, paddingNeeded + 2);
  const otherSports: EventSport[] = ['Basketball', 'Tennis'];
  const otherHours = Array.from({ length: otherCount }, () => randomInt(10, 21)).sort((a, b) => a - b);

  for (let i = 0; i < otherCount; i++) {
    const sport = randomElement(otherSports);
    const matchup = pickFixedMatchups(sport === 'Basketball' ? BASKETBALL_TEAMS_FIXED : TENNIS_PLAYERS_FIXED, 1)[0];
    
    if (!matchup) continue;

    const homePlayers = getOrCreatePlayersForTeam(matchup.home.id, sport, usedNames, registry);
    const awayPlayers = getOrCreatePlayersForTeam(matchup.away.id, sport, usedNames, registry);

    events.push({
      id: generateId(),
      sport,
      day,
      kickoffHour: otherHours[i],
      status: 'upcoming',
      homeTeam: { id: matchup.home.id, name: `${matchup.home.emoji} ${matchup.home.name}`, strength: matchup.home.strength, players: homePlayers },
      awayTeam: { id: matchup.away.id, name: `${matchup.away.emoji} ${matchup.away.name}`, strength: matchup.away.strength, players: awayPlayers },
      odds: calculateOdds(matchup.home.strength, matchup.away.strength, sport !== 'Basketball'),
      markets: [],
    });
  }

  // Sort all events by kickoff
  events.sort((a, b) => a.kickoffHour - b.kickoffHour);

  return { events, updatedRegistry: registry };
}

// ── Detailed Match Simulation ──

export function simulateDetailedMatch(event: MatchEvent): DetailedMatchResult {
  const { homeTeam, awayTeam, sport } = event;
  const playerStats: Record<string, PlayerGameLog> = {};
  const total = homeTeam.strength + awayTeam.strength;

  if (sport === 'Football') {
    return simulateFootball(homeTeam, awayTeam, total, playerStats, event.isKnockout, event.firstLegScore);
  } else if (sport === 'Basketball') {
    return simulateBasketball(homeTeam, awayTeam, total, playerStats);
  } else {
    return simulateTennis(homeTeam, awayTeam, total, playerStats);
  }
}

function simulateFootball(home: Team, away: Team, total: number, playerStats: Record<string, PlayerGameLog>, isKnockout?: boolean, firstLegScore?: { home: number, away: number }): DetailedMatchResult {
  const homeAdv = 1.1;
  const hExpGoals = (home.strength / 45) * homeAdv * randomFloat(0.7, 1.3);
  const aExpGoals = (away.strength / 45) * randomFloat(0.7, 1.3);

  const h1Goals = poisson(hExpGoals * 0.45);
  const h2Goals = poisson(hExpGoals * 0.55);
  const a1Goals = poisson(aExpGoals * 0.45);
  const a2Goals = poisson(aExpGoals * 0.55);

  const homeScore = h1Goals + h2Goals;
  const awayScore = a1Goals + a2Goals;

  const hCorners1 = poisson(2.5 * (home.strength / total));
  const hCorners2 = poisson(2.8 * (home.strength / total));
  const aCorners1 = poisson(2.5 * (away.strength / total));
  const aCorners2 = poisson(2.8 * (away.strength / total));

  // Simulate player stats for starters (first 11)
  const homeStarters = home.players.slice(0, 11);
  const awayStarters = away.players.slice(0, 11);

  const allStarters = [
    ...homeStarters.map(p => ({ player: p, side: 'home' as const })),
    ...awayStarters.map(p => ({ player: p, side: 'away' as const })),
  ];

  // Distribute goals among players
  const homeGoalScorers = distributeAmong(homeStarters.filter(p => p.position !== 'GK'), homeScore, 'goalsPer90');
  const awayGoalScorers = distributeAmong(awayStarters.filter(p => p.position !== 'GK'), awayScore, 'goalsPer90');
  const homeAssistors = distributeAmong(homeStarters.filter(p => p.position !== 'GK'), Math.min(homeScore, poisson(homeScore * 0.7)), 'assistsPer90');
  const awayAssistors = distributeAmong(awayStarters.filter(p => p.position !== 'GK'), Math.min(awayScore, poisson(awayScore * 0.7)), 'assistsPer90');

  const timeline: TimelineEvent[] = [];
  let matchYellows = 0;
  const cardMult = ((home.manager?.aggression || 0.5) + (away.manager?.aggression || 0.5)) / 2;

  allStarters.forEach(({ player, side }) => {
    const t = player.tendency;
    const teamId = side === 'home' ? home.id : away.id;
    const isGk = player.position === 'GK';
    const shots = isGk ? 0 : poisson(t.shotsPerGame);
    const shotsOnTarget = Math.min(shots, Math.round(shots * t.shotsOnTargetPct + (Math.random() - 0.5) * 0.5));
    const foulsCommitted = poisson(t.foulsPerGame);
    const foulsSuffered = poisson(t.foulsPerGame * 0.7);
    
    const hasCard = Math.random() < t.cardChance * (cardMult / 2 + 0.5);
    const isRed = hasCard && Math.random() < 0.05 * cardMult;
    const hasYellow = hasCard && !isRed;
    
    if (hasYellow || isRed) matchYellows++;

    const pGoals = homeGoalScorers[player.id] || awayGoalScorers[player.id] || 0;
    const pAssists = homeAssistors[player.id] || awayAssistors[player.id] || 0;
    const yellowCards = hasYellow ? 1 : 0;
    const redCards = isRed ? 1 : 0;

    // Timeline: Goals
    for(let i=0; i<pGoals; i++) {
        timeline.push({ minute: randomInt(1, 90), type: 'goal', teamId, playerId: player.id });
    }
    // Cards
    if(yellowCards) timeline.push({ minute: randomInt(1, 90), type: 'yellow_card', teamId, playerId: player.id });
    if(redCards) timeline.push({ minute: randomInt(yellowCards ? 20 : 1, 90), type: 'red_card', teamId, playerId: player.id });
    
    // Timeline: Some Shots (capping at 2 for performance)
    for(let i=0; i<Math.min(2, shotsOnTarget); i++) {
        timeline.push({ minute: randomInt(1, 90), type: 'shot', teamId, playerId: player.id });
    }

    playerStats[player.id] = {
      day: 0,
      goals: pGoals,
      assists: pAssists,
      shots,
      shotsOnTarget: Math.max(shotsOnTarget, pGoals),
      foulsCommitted,
      foulsSuffered,
      yellowCards,
      redCards,
    };
  });

  // Sort timeline
  timeline.sort((a,b) => a.minute - b.minute);

  const winner: 'home' | 'away' | 'draw' = homeScore > awayScore ? 'home' : awayScore > homeScore ? 'away' : 'draw';

  let penalties;
  if (isKnockout && firstLegScore) {
     const aggHome = homeScore + firstLegScore.away;
     const aggAway = awayScore + firstLegScore.home;
     if (aggHome === aggAway) {
        // penalties
        let pHome = randomInt(3, 5);
        let pAway = randomInt(3, 5);
        while (pHome === pAway) {
           pHome += Math.random() > 0.5 ? 1 : 0;
           pAway += Math.random() > 0.5 ? 1 : 0;
        }
        penalties = {
           homeScore: pHome,
           awayScore: pAway,
           winner: pHome > pAway ? 'home' : 'away' as 'home' | 'away'
        };
     }
  }

  return {
    homeScore, awayScore, winner,
    firstHalf: { homeGoals: h1Goals, awayGoals: a1Goals, homeCorners: hCorners1, awayCorners: aCorners1 },
    secondHalf: { homeGoals: h2Goals, awayGoals: a2Goals, homeCorners: hCorners2, awayCorners: aCorners2 },
    totalCorners: hCorners1 + hCorners2 + aCorners1 + aCorners2,
    totalCards: matchYellows,
    homeCorners: hCorners1 + hCorners2,
    awayCorners: aCorners1 + aCorners2,
    playerStats,
    timeline,
    penalties,
  };
}

function simulateBasketball(home: Team, away: Team, total: number, playerStats: Record<string, PlayerGameLog>): DetailedMatchResult {
  const quarters: number[] = [];
  let hTotal = 0, aTotal = 0;

  for (let q = 0; q < 4; q++) {
    const hQ = randomInt(18, 32) + Math.floor((home.strength - 60) / 4);
    const aQ = randomInt(18, 32) + Math.floor((away.strength - 60) / 4);
    quarters.push(hQ, aQ);
    hTotal += hQ;
    aTotal += aQ;
  }
  if (hTotal === aTotal) hTotal += randomInt(1, 5); // OT

  // Player stats
  const homeStarters = home.players.slice(0, 5);
  const awayStarters = away.players.slice(0, 5);
  const allPlayers = [...homeStarters, ...awayStarters];

  // Distribute points
  const hPointsDist = distributePointsBball(homeStarters, hTotal);
  const aPointsDist = distributePointsBball(awayStarters, aTotal);

  allPlayers.forEach(player => {
    const t = player.tendency;
    const pts = hPointsDist[player.id] || aPointsDist[player.id] || 0;
    playerStats[player.id] = {
      day: 0, goals: 0, assists: 0, shots: 0, shotsOnTarget: 0,
      foulsCommitted: poisson(t.foulsPerGame), foulsSuffered: 0,
      yellowCards: 0, redCards: 0,
      points: pts,
      rebounds: poisson(t.reboundsPerGame || 3),
      bballAssists: poisson(t.assistsPerGameBball || 2),
    };
  });

  return {
    homeScore: hTotal, awayScore: aTotal,
    winner: hTotal > aTotal ? 'home' : 'away',
    firstHalf: { homeGoals: 0, awayGoals: 0, homeCorners: 0, awayCorners: 0 },
    secondHalf: { homeGoals: 0, awayGoals: 0, homeCorners: 0, awayCorners: 0 },
    totalCorners: 0, totalCards: 0, homeCorners: 0, awayCorners: 0,
    playerStats,
    timeline: [],
    quarters,
  };
}

function simulateTennis(home: Team, away: Team, total: number, playerStats: Record<string, PlayerGameLog>): DetailedMatchResult {
  const homeProb = home.strength / total;
  const sets: [number, number][] = [];
  let hSets = 0, aSets = 0;

  while (hSets < 2 && aSets < 2) {
    if (Math.random() < homeProb) {
      const loserGames = randomInt(0, 5);
      sets.push([6, loserGames]);
      hSets++;
    } else {
      const loserGames = randomInt(0, 5);
      sets.push([loserGames, 6]);
      aSets++;
    }
  }

  const totalGames = sets.reduce((s, set) => s + set[0] + set[1], 0);

  // Player stats (each "team" is 1 player in tennis)
  [home.players[0], away.players[0]].forEach(player => {
    if (!player) return;
    const t = player.tendency;
    playerStats[player.id] = {
      day: 0, goals: 0, assists: 0, shots: 0, shotsOnTarget: 0,
      foulsCommitted: 0, foulsSuffered: 0, yellowCards: 0, redCards: 0,
      aces: poisson(t.acesPerMatch || 4),
      doubleFaults: poisson(2),
    };
  });

  return {
    homeScore: hSets, awayScore: aSets,
    winner: hSets > aSets ? 'home' : 'away',
    firstHalf: { homeGoals: 0, awayGoals: 0, homeCorners: 0, awayCorners: 0 },
    secondHalf: { homeGoals: 0, awayGoals: 0, homeCorners: 0, awayCorners: 0 },
    totalCorners: 0, totalCards: 0, homeCorners: 0, awayCorners: 0,
    playerStats,
    timeline: [],
    sets,
    totalGames,
  };
}

// ── Helpers ──

function distributeAmong(players: Player[], count: number, tendencyKey: keyof PlayerTendency): Record<string, number> {
  const result: Record<string, number> = {};
  if (count <= 0 || players.length === 0) return result;

  const weights = players.map(p => Math.max(0.01, (p.tendency[tendencyKey] as number) || 0.01));
  const totalWeight = weights.reduce((s, w) => s + w, 0);

  for (let i = 0; i < count; i++) {
    let r = Math.random() * totalWeight;
    for (let j = 0; j < players.length; j++) {
      r -= weights[j];
      if (r <= 0) {
        result[players[j].id] = (result[players[j].id] || 0) + 1;
        break;
      }
    }
    // Fallback
    if (r > 0) {
      const last = players[players.length - 1];
      result[last.id] = (result[last.id] || 0) + 1;
    }
  }
  return result;
}

function distributePointsBball(players: Player[], totalPoints: number): Record<string, number> {
  const result: Record<string, number> = {};
  const weights = players.map(p => p.tendency.pointsPerGame || 10);
  const totalWeight = weights.reduce((s, w) => s + w, 0);

  let remaining = totalPoints;
  players.forEach((p, i) => {
    if (i === players.length - 1) {
      result[p.id] = remaining;
    } else {
      const share = Math.round((weights[i] / totalWeight) * totalPoints * randomFloat(0.7, 1.3));
      const pts = Math.min(remaining, Math.max(0, share));
      result[p.id] = pts;
      remaining -= pts;
    }
  });
  return result;
}
