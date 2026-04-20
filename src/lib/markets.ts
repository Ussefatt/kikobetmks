// ═══════════════════════════════════════════
// FakeBet v2 — Market Generation & Resolution
// ═══════════════════════════════════════════

import type { Market, MarketOutcome, MatchEvent, DetailedMatchResult, Player, EventSport } from './types';
import { generateId } from './eventGenerator';

function oddFromProb(prob: number, margin: number = 1.06): number {
  return Math.max(1.05, Number((1 / Math.max(0.01, prob) / margin).toFixed(2)));
}

// ══════════════════════════════════════
// MARKET GENERATION
// ══════════════════════════════════════

export function generateMarketsForEvent(event: MatchEvent, registry?: Record<string, any>): Market[] {
  const markets: Market[] = [];
  const { sport, homeTeam, awayTeam, id: eventId } = event;

  if (sport === 'Football') {
    markets.push(...generateFootballMarkets(event, registry));
  } else if (sport === 'Basketball') {
    markets.push(...generateBasketballMarkets(event));
  } else {
    markets.push(...generateTennisMarkets(event));
  }

  return markets;
}

// ── FOOTBALL MARKETS ──

function generateFootballMarkets(event: MatchEvent, registry?: Record<string, any>): Market[] {
  const markets: Market[] = [];
  const { id: eid, homeTeam: h, awayTeam: a, odds } = event;
  const hStr = h.strength, aStr = a.strength, total = hStr + aStr;

  // Helper: get real avg from game logs (falls back to tendency)
  const getPlayerAvg = (playerId: string, stat: string, fallback: number): number => {
    const reg = registry?.[playerId];
    if (!reg || !reg.gameLogs || reg.gameLogs.length < 2) return fallback;
    const logs = reg.gameLogs;
    const sum = logs.reduce((a: number, l: any) => a + (l[stat] || 0), 0);
    return sum / logs.length;
  };

  // 1. Match Result 1X2
  const resultOutcomes = [
    { id: generateId(), label: `${h.name}`, odds: odds.home },
    { id: generateId(), label: `${a.name}`, odds: odds.away },
  ];
  if (odds.draw) {
    resultOutcomes.splice(1, 0, { id: generateId(), label: 'Empate', odds: odds.draw });
  }

  markets.push({
    id: generateId(), eventId: eid, category: 'match_result', name: odds.draw ? 'Resultado Final' : 'Vencedor', sport: 'Football',
    outcomes: resultOutcomes,
  });

  // 2. Double Chance
  if (odds.draw) {
    const dc1x = oddFromProb(0.65 + (hStr - aStr) / total * 0.2);
    const dc12 = oddFromProb(0.75);
    const dcx2 = oddFromProb(0.65 + (aStr - hStr) / total * 0.2);
    markets.push({
      id: generateId(), eventId: eid, category: 'match_result', name: 'Dupla Chance', sport: 'Football',
      outcomes: [
        { id: generateId(), label: `${h.name} ou Empate`, odds: dc1x },
        { id: generateId(), label: `${h.name} ou ${a.name}`, odds: dc12 },
        { id: generateId(), label: `${a.name} ou Empate`, odds: dcx2 },
      ],
    });
  }

  // 3. Goals Over/Under
  const expectedGoals = (hStr + aStr) / 45;
  [0.5, 1.5, 2.5, 3.5, 4.5].forEach(line => {
    const overProb = Math.min(0.95, Math.max(0.05, 1 - poissonCdf(Math.floor(line), expectedGoals)));
    markets.push({
      id: generateId(), eventId: eid, category: 'goals', name: `Gols Over/Under ${line}`, sport: 'Football',
      outcomes: [
        { id: generateId(), label: `Mais de ${line}`, odds: oddFromProb(overProb) },
        { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - overProb) },
      ],
    });
  });

  // 4. Both Teams to Score
  const bttsProb = Math.min(0.85, Math.max(0.25, (hStr * aStr) / (total * 50)));
  markets.push({
    id: generateId(), eventId: eid, category: 'goals', name: 'Ambas Marcam', sport: 'Football',
    outcomes: [
      { id: generateId(), label: 'Sim', odds: oddFromProb(bttsProb) },
      { id: generateId(), label: 'Não', odds: oddFromProb(1 - bttsProb) },
    ],
  });

  // 5. First Half Result
  markets.push({
    id: generateId(), eventId: eid, category: 'half_time', name: 'Resultado 1º Tempo', sport: 'Football',
    outcomes: [
      { id: generateId(), label: `${h.name}`, odds: oddFromProb(0.35 + (hStr - aStr) / total * 0.15) },
      { id: generateId(), label: 'Empate', odds: oddFromProb(0.40) },
      { id: generateId(), label: `${a.name}`, odds: oddFromProb(0.35 + (aStr - hStr) / total * 0.15) },
    ],
  });

  // 6. Corners Over/Under
  const expCorners = 9 + (hStr + aStr - 100) / 20;
  [7.5, 8.5, 9.5, 10.5, 11.5].forEach(line => {
    const overProb = Math.min(0.9, Math.max(0.1, 1 - poissonCdf(Math.floor(line), expCorners)));
    markets.push({
      id: generateId(), eventId: eid, category: 'corners', name: `Escanteios Over/Under ${line}`, sport: 'Football',
      outcomes: [
        { id: generateId(), label: `Mais de ${line}`, odds: oddFromProb(overProb) },
        { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - overProb) },
      ],
    });
  });

  // 6.5 Team Shots on Target
  const hSOTExp = (hStr / 100) * 5.5;
  const aSOTExp = (aStr / 100) * 5.5;
  [hSOTExp, aSOTExp].forEach((exp, idx) => {
    const team = idx === 0 ? h : a;
    [2.5, 3.5, 4.5, 5.5, 6.5].forEach(line => {
      const overProb = Math.min(0.9, Math.max(0.1, 1 - poissonCdf(Math.floor(line), exp)));
      if (overProb > 0.15 && overProb < 0.85) {
        markets.push({
          id: generateId(), eventId: eid, category: 'team_shots', name: `${team.name} — Chutes no Gol O/U ${line}`, sport: 'Football',
          outcomes: [
            { id: generateId(), label: `Mais de ${line}`, odds: oddFromProb(overProb) },
            { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - overProb) },
          ],
        });
      }
    });
  });

  // 7. Player Markets — DYNAMIC ODDS based on actual game history
  const homeOutfield = h.players.filter(p => p.position !== 'GK');
  const awayOutfield = a.players.filter(p => p.position !== 'GK');

  [...homeOutfield.map(p => ({ p, side: 'home' as const })), ...awayOutfield.map(p => ({ p, side: 'away' as const }))].forEach(({ p, side }) => {
    const t = p.tendency;

    // Use REAL averages when available, fallback to tendency
    const realGoalAvg = getPlayerAvg(p.id, 'goals', t.goalsPer90);
    const realShotAvg = getPlayerAvg(p.id, 'shotsOnTarget', t.shotsPerGame * t.shotsOnTargetPct);
    const realFoulAvg = getPlayerAvg(p.id, 'foulsCommitted', t.foulsPerGame);
    const realCardAvg = getPlayerAvg(p.id, 'yellowCards', t.cardChance);
    const realAssistAvg = getPlayerAvg(p.id, 'assists', t.assistsPer90);

    // Player to score — dynamically priced!
    if (t.goalsPer90 > 0.02 || realGoalAvg > 0.05) {
      const scoreProb = Math.min(0.85, Math.max(0.04, realGoalAvg * 1.1));
      markets.push({
        id: generateId(), eventId: eid, category: 'player_goals', name: `${p.name} — Marca Gol`, sport: 'Football',
        playerId: p.id, playerName: p.name, playerTeam: side,
        outcomes: [
          { id: generateId(), label: 'Sim', odds: oddFromProb(scoreProb) },
          { id: generateId(), label: 'Não', odds: oddFromProb(1 - scoreProb) },
        ],
      });
    }

    // Player shots on target — dynamic
    if (t.shotsPerGame > 0.3 || realShotAvg > 0.3) {
      [1, 2, 3].forEach(line => {
        const prob = Math.min(0.90, Math.max(0.03, 1 - poissonCdf(line - 1, Math.max(0.1, realShotAvg))));
        if (prob > 0.03 && prob < 0.95) {
          markets.push({
            id: generateId(), eventId: eid, category: 'player_shots', name: `${p.name} — ${line}+ Chutes no Gol`, sport: 'Football',
            playerId: p.id, playerName: p.name, playerTeam: side,
            outcomes: [
              { id: generateId(), label: `${line}+ chutes`, odds: oddFromProb(prob) },
              { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - prob) },
            ],
          });
        }
      });
    }

    // Player fouls — dynamic
    if (t.foulsPerGame > 0.5 || realFoulAvg > 0.5) {
      [1, 2].forEach(line => {
        const prob = Math.min(0.85, 1 - poissonCdf(line - 1, Math.max(0.1, realFoulAvg)));
        if (prob > 0.05 && prob < 0.95) {
          markets.push({
            id: generateId(), eventId: eid, category: 'player_fouls', name: `${p.name} — ${line}+ Faltas`, sport: 'Football',
            playerId: p.id, playerName: p.name, playerTeam: side,
            outcomes: [
              { id: generateId(), label: `${line}+ faltas`, odds: oddFromProb(prob) },
              { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - prob) },
            ],
          });
        }
      });
    }

    // Player card — dynamic
    if (t.cardChance > 0.05 || realCardAvg > 0.05) {
      const cardProb = Math.min(0.7, Math.max(0.03, realCardAvg > 0.01 ? realCardAvg : t.cardChance));
      markets.push({
        id: generateId(), eventId: eid, category: 'player_cards', name: `${p.name} — Toma Cartão`, sport: 'Football',
        playerId: p.id, playerName: p.name, playerTeam: side,
        outcomes: [
          { id: generateId(), label: 'Sim', odds: oddFromProb(cardProb) },
          { id: generateId(), label: 'Não', odds: oddFromProb(1 - cardProb) },
        ],
      });
    }

    // Player assist — dynamic
    if (t.assistsPer90 > 0.03 || realAssistAvg > 0.03) {
      const prob = Math.min(0.6, Math.max(0.03, realAssistAvg * 1.3));
      markets.push({
        id: generateId(), eventId: eid, category: 'player_assists', name: `${p.name} — 1+ Assistência`, sport: 'Football',
        playerId: p.id, playerName: p.name, playerTeam: side,
        outcomes: [
          { id: generateId(), label: '1+ assist.', odds: oddFromProb(prob) },
          { id: generateId(), label: 'Nenhuma', odds: oddFromProb(1 - prob) },
        ],
      });
    }
  });

  // 8. Match Cards Over/Under
  const expMatchCards = 4.5 + (hStr + aStr - 100) / 40;
  [3.5, 4.5, 5.5, 6.5].forEach(line => {
    const overProb = Math.min(0.85, Math.max(0.15, 1 - poissonCdf(Math.floor(line), expMatchCards)));
    markets.push({
      id: generateId(), eventId: eid, category: 'match_cards', name: `Cartões Over/Under ${line}`, sport: 'Football',
      outcomes: [
        { id: generateId(), label: `Mais de ${line}`, odds: oddFromProb(overProb) },
        { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - overProb) },
      ],
    });
  });

  // 9. Manager Cards
  [h, a].forEach(team => {
      if (team.manager) {
          const mgrProb = Math.min(0.25, Math.max(0.05, team.manager.aggression * 0.2));
          markets.push({
            id: generateId(), eventId: eid, category: 'manager_cards', name: `Técnico ${team.manager.name} Toma Cartão?`, sport: 'Football',
            outcomes: [
              { id: generateId(), label: 'Sim', odds: oddFromProb(mgrProb) },
              { id: generateId(), label: 'Não', odds: oddFromProb(1 - mgrProb) },
            ],
          });
      }
  });

  // 12. Copa Markets (Knockout)
  if (event.isKnockout) {
     markets.push({
       id: generateId(), eventId: eid, category: 'match_result', name: 'Para se Classificar', sport: 'Football',
       outcomes: [
         { id: 'qualify_1', label: h.name, odds: oddFromProb(0.5) },
         { id: 'qualify_2', label: a.name, odds: oddFromProb(0.5) },
       ]
     });

     if (event.leg === 2) {
        markets.push({
           id: generateId(), eventId: eid, category: 'match_result', name: 'Vai Para os Pênaltis?', sport: 'Football',
           outcomes: [
             { id: 'pens_yes', label: 'Sim', odds: oddFromProb(0.12) },
             { id: 'pens_no', label: 'Não', odds: oddFromProb(0.88) },
           ]
        });
     }
  }

  return markets;
}

// ── BASKETBALL MARKETS ──

function generateBasketballMarkets(event: MatchEvent): Market[] {
  const markets: Market[] = [];
  const { id: eid, homeTeam: h, awayTeam: a, odds } = event;

  // Moneyline
  markets.push({
    id: generateId(), eventId: eid, category: 'match_result', name: 'Vencedor', sport: 'Basketball',
    outcomes: [
      { id: generateId(), label: h.name, odds: odds.home },
      { id: generateId(), label: a.name, odds: odds.away },
    ],
  });

  // Total Points O/U
  const expTotal = 190 + (h.strength + a.strength - 120) / 3;
  [189.5, 199.5, 209.5, 219.5].forEach(line => {
    const overProb = Math.min(0.85, Math.max(0.15, 0.5 + (expTotal - line) / 40));
    markets.push({
      id: generateId(), eventId: eid, category: 'points', name: `Total Pontos O/U ${line}`, sport: 'Basketball',
      outcomes: [
        { id: generateId(), label: `Mais de ${line}`, odds: oddFromProb(overProb) },
        { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - overProb) },
      ],
    });
  });

  // Player points
  const allPlayers = [...h.players.slice(0, 5).map(p => ({ p, side: 'home' as const })), ...a.players.slice(0, 5).map(p => ({ p, side: 'away' as const }))];
  allPlayers.forEach(({ p, side }) => {
    const exp = p.tendency.pointsPerGame || 12;
    [14.5, 19.5, 24.5].forEach(line => {
      const prob = Math.min(0.85, Math.max(0.08, 0.5 + (exp - line) / 20));
      if (prob > 0.05 && prob < 0.95) {
        markets.push({
          id: generateId(), eventId: eid, category: 'player_points', name: `${p.name} — ${line}+ Pts`, sport: 'Basketball',
          playerId: p.id, playerName: p.name, playerTeam: side,
          outcomes: [
            { id: generateId(), label: `${line}+ pts`, odds: oddFromProb(prob) },
            { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - prob) },
          ],
        });
      }
    });
  });

  return markets;
}

// ── TENNIS MARKETS ──

function generateTennisMarkets(event: MatchEvent): Market[] {
  const markets: Market[] = [];
  const { id: eid, homeTeam: h, awayTeam: a, odds } = event;
  const total = h.strength + a.strength;
  const hProb = h.strength / total;

  // Winner
  markets.push({
    id: generateId(), eventId: eid, category: 'match_result', name: 'Vencedor', sport: 'Tennis',
    outcomes: [
      { id: generateId(), label: h.name, odds: odds.home },
      { id: generateId(), label: a.name, odds: odds.away },
    ],
  });

  // Score line
  const prob20 = hProb * 0.55;
  const prob02 = (1 - hProb) * 0.55;
  const prob21 = hProb * 0.45;
  const prob12 = (1 - hProb) * 0.45;
  markets.push({
    id: generateId(), eventId: eid, category: 'sets', name: 'Placar Exato (Sets)', sport: 'Tennis',
    outcomes: [
      { id: generateId(), label: '2-0', odds: oddFromProb(prob20) },
      { id: generateId(), label: '2-1', odds: oddFromProb(prob21) },
      { id: generateId(), label: '1-2', odds: oddFromProb(prob12) },
      { id: generateId(), label: '0-2', odds: oddFromProb(prob02) },
    ],
  });

  // Total Games O/U
  [18.5, 20.5, 22.5].forEach(line => {
    const expGames = 20 + Math.abs(hProb - 0.5) * -8;
    const prob = Math.min(0.85, Math.max(0.15, 0.5 + (expGames - line) / 10));
    markets.push({
      id: generateId(), eventId: eid, category: 'games', name: `Total Games O/U ${line}`, sport: 'Tennis',
      outcomes: [
        { id: generateId(), label: `Mais de ${line}`, odds: oddFromProb(prob) },
        { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - prob) },
      ],
    });
  });

  // Aces
  [h, a].forEach(team => {
    const player = team.players[0];
    if (!player) return;
    const expAces = player.tendency.acesPerMatch || 4;
    [3.5, 5.5, 7.5].forEach(line => {
      const prob = Math.min(0.85, Math.max(0.08, 1 - poissonCdf(Math.floor(line), expAces)));
      if (prob > 0.05 && prob < 0.95) {
        markets.push({
          id: generateId(), eventId: eid, category: 'aces', name: `${player.name} — ${line}+ Aces`, sport: 'Tennis',
          playerId: player.id, playerName: player.name, playerTeam: team === h ? 'home' : 'away',
          outcomes: [
            { id: generateId(), label: `${line}+ aces`, odds: oddFromProb(prob) },
            { id: generateId(), label: `Menos de ${line}`, odds: oddFromProb(1 - prob) },
          ],
        });
      }
    });
  });

  return markets;
}

// ══════════════════════════════════════
// MARKET RESOLUTION
// ══════════════════════════════════════

export function resolveMarketOutcome(market: Market, outcomeId: string, result: DetailedMatchResult, event: MatchEvent): boolean {
  const outcome = market.outcomes.find(o => o.id === outcomeId);
  if (!outcome) return false;
  const label = outcome.label;
  const idx = market.outcomes.indexOf(outcome);

  switch (market.category) {
    case 'match_result': {
      if (market.name === 'Resultado Final' || market.name === 'Vencedor') {
        if (idx === 0) return result.winner === 'home';
        if (label === 'Empate') return result.winner === 'draw';
        return result.winner === 'away';
      }
      if (market.name === 'Dupla Chance') {
        if (idx === 0) return result.winner === 'home' || result.winner === 'draw';
        if (idx === 1) return result.winner === 'home' || result.winner === 'away';
        return result.winner === 'away' || result.winner === 'draw';
      }
      if (market.name === 'Para se Classificar') {
         if (outcomeId === 'qualify_1') return result.winner === 'home' || result.penalties?.winner === 'home';
         if (outcomeId === 'qualify_2') return result.winner === 'away' || result.penalties?.winner === 'away';
         return false;
      }
      if (market.name === 'Vai Para os Pênaltis?') {
         const hasPens = !!result.penalties;
         if (outcomeId === 'pens_yes') return hasPens;
         if (outcomeId === 'pens_no') return !hasPens;
         return false;
      }
      return false;
    }

    case 'goals': {
      const totalGoals = result.homeScore + result.awayScore;
      if (market.name.includes('Over/Under')) {
        const line = parseFloat(market.name.split(' ').pop()!);
        if (label.startsWith('Mais')) return totalGoals > line;
        return totalGoals < line;
      }
      if (market.name === 'Ambas Marcam') {
        const btts = result.homeScore > 0 && result.awayScore > 0;
        return label === 'Sim' ? btts : !btts;
      }
      return false;
    }

    case 'half_time': {
      const ht = result.firstHalf;
      if (idx === 0) return ht.homeGoals > ht.awayGoals;
      if (label === 'Empate') return ht.homeGoals === ht.awayGoals;
      return ht.awayGoals > ht.homeGoals;
    }

    case 'corners': {
      const line = parseFloat(market.name.split(' ').pop()!);
      if (label.startsWith('Mais')) return result.totalCorners > line;
      return result.totalCorners < line;
    }

    case 'team_shots': {
      const teamMatch = market.name.split(' —')[0];
      const line = parseFloat(market.name.split(' ').pop()!);
      const isHome = teamMatch === event.homeTeam.name;
      const targetTeam = isHome ? event.homeTeam : event.awayTeam;
      
      let teamSot = 0;
      targetTeam.players.forEach(p => {
        const stats = result.playerStats[p.id];
        if (stats) teamSot += stats.shotsOnTarget;
      });

      if (label.startsWith('Mais')) return teamSot > line;
      return teamSot < line;
    }

    case 'player_goals': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return label === 'Não';
      return label === 'Sim' ? stats.goals > 0 : stats.goals === 0;
    }

    case 'player_shots': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return idx === 1;
      const line = parseInt(market.name.match(/(\d+)\+/)?.[1] || '1');
      return idx === 0 ? stats.shotsOnTarget >= line : stats.shotsOnTarget < line;
    }

    case 'player_fouls': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return idx === 1;
      const line = parseInt(market.name.match(/(\d+)\+/)?.[1] || '1');
      return idx === 0 ? stats.foulsCommitted >= line : stats.foulsCommitted < line;
    }

    case 'player_cards': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return label === 'Não';
      return label === 'Sim' ? stats.yellowCards > 0 || stats.redCards > 0 : stats.yellowCards === 0 && stats.redCards === 0;
    }

    case 'player_assists': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return label === 'Nenhuma';
      return idx === 0 ? stats.assists > 0 : stats.assists === 0;
    }

    case 'manager_cards': {
      const isHomeMgr = market.name.includes(event.homeTeam.manager?.name || '@@@@');
      const side = isHomeMgr ? 'home' : 'away';
      const wasCarded = !!result.managerCarded?.[side];
      return label === 'Sim' ? wasCarded : !wasCarded;
    }

    case 'match_cards': {
      const total = result.totalCards || 0;
      const line = parseFloat(market.name.split(' ').pop()!);
      return label.startsWith('Mais') ? total > line : total < line;
    }

    case 'points': {
      const total = result.homeScore + result.awayScore;
      const line = parseFloat(market.name.split(' ').pop()!);
      return label.startsWith('Mais') ? total > line : total < line;
    }

    case 'player_points': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return idx === 1;
      const line = parseFloat(market.name.match(/([\d.]+)\+/)?.[1] || '15');
      return idx === 0 ? (stats.points || 0) >= line : (stats.points || 0) < line;
    }

    case 'sets': {
      if (!result.sets) return false;
      const hSets = result.homeScore, aSets = result.awayScore;
      if (label === '2-0') return hSets === 2 && aSets === 0;
      if (label === '2-1') return hSets === 2 && aSets === 1;
      if (label === '1-2') return hSets === 1 && aSets === 2;
      if (label === '0-2') return hSets === 0 && aSets === 2;
      return false;
    }

    case 'games': {
      const total = result.totalGames || 0;
      const line = parseFloat(market.name.split(' ').pop()!);
      return label.startsWith('Mais') ? total > line : total < line;
    }

    case 'aces': {
      const stats = result.playerStats[market.playerId!];
      if (!stats) return idx === 1;
      const line = parseFloat(market.name.match(/([\d.]+)\+/)?.[1] || '4');
      return idx === 0 ? (stats.aces || 0) >= line : (stats.aces || 0) < line;
    }

    default:
      return false;
  }
}

// ── Poisson CDF helper ──

function poissonCdf(k: number, lambda: number): number {
  let sum = 0;
  for (let i = 0; i <= k; i++) {
    sum += (Math.pow(lambda, i) * Math.exp(-lambda)) / factorial(i);
  }
  return Math.min(1, sum);
}

function factorial(n: number): number {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
