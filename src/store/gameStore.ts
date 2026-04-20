// ═══════════════════════════════════════════
// FakeBet v2 — Game Store (Hourly Time, Multiples, Boosts)
// ═══════════════════════════════════════════

import { create } from 'zustand';
import type { AppState, Goals, Bet, BetSelection, MatchEvent, Player, OutrightBet, DetailedMatchResult } from '../lib/types';
import { generateDailyEvents, simulateDetailedMatch, generateLiveResult } from '../lib/eventGenerator';
import { generateMarketsForEvent, resolveMarketOutcome } from '../lib/markets';
import { generateCupSchedule, generateLeagueSchedule } from '../lib/scheduleGenerator';
import type { ScheduledMatch } from '../lib/scheduleGenerator';

function initDay(day: number, schedule: ScheduledMatch[], registry: Record<string, Player>) {
  const { events, updatedRegistry } = generateDailyEvents(day, schedule, registry);
  // Generate markets for each event — pass registry so odds adapt to real stats
  const eventsWithMarkets = events.map(e => ({
    ...e,
    markets: generateMarketsForEvent(e, updatedRegistry),
  }));
  return { events: eventsWithMarkets, registry: updatedRegistry };
}

const startSchedule = [...generateCupSchedule(5), ...generateLeagueSchedule(35)];
const initialRegistry: Record<string, Player> = {};
const { events: initialEvents, registry: startRegistry } = initDay(1, startSchedule, initialRegistry);

export const useGameStore = create<AppState>((set, get) => ({
  isSetupComplete: false,
  currentDay: 1,
  currentHour: 10,
  bankroll: 0,
  startingBankroll: 0,
  startOfDayBankroll: 0,
  startOfWeekBankroll: 0,
  profile: 'medium',
  goals: { daily: null, weekly: null, monthly: null },
  selfExcluded: false,
  favoriteTeams: [],
  premium: { isActive: false, costPercent: 0 },
  activeBets: [],
  betHistory: [],
  betSlip: [],
  todaysEvents: initialEvents,
  pastEvents: [],
  seasonSchedule: startSchedule,
  outrightBets: [],
  oddsBoost: { id: 'boost', usedToday: false, boostPct: 15 },
  playerRegistry: startRegistry,
  autoLiveEventId: null,

  clearAutoLiveEvent: () => set({ autoLiveEventId: null }),

  setupGame: (bankroll, profile, goals, selfExcluded, favoriteTeams) =>
    set({
      isSetupComplete: true,
      bankroll,
      startingBankroll: bankroll,
      startOfDayBankroll: bankroll,
      startOfWeekBankroll: bankroll,
      profile,
      goals,
      selfExcluded,
      favoriteTeams,
    }),

  // ── TIME CONTROLS ──

  advanceHour: () =>
    set((state) => {
      const nextHour = state.currentHour + 1;

      if (nextHour > 23) {
        return advanceDayLogic(state);
      }

      let newLiveEventWithBet: string | null = null;

      const updatedEvents = state.todaysEvents.map(event => {
        // Match just kicked off → simulate fully and go live with partial result
        if (event.kickoffHour === state.currentHour && event.status === 'upcoming') {
          const result = runSimulationWithContext(event, state);
          const partialResult = generateLiveResult(event, result);
          
          if (!newLiveEventWithBet && state.activeBets.some(b => b.selections.some(s => s.eventId === event.id))) {
            newLiveEventWithBet = event.id;
          }

          return { ...event, status: 'live' as const, liveResult: partialResult, result };
        }
        // Match was live → finishes now
        if (event.status === 'live') {
          // Already have result, just update player logs
          Object.entries(event.result!.playerStats).forEach(([pid, log]) => {
            const player = state.playerRegistry[pid];
            if (player) {
              log.day = state.currentDay;
              player.gameLogs.push(log);
            }
          });
          return { ...event, status: 'finished' as const, liveResult: undefined };
        }
        return event;
      });

      const { bankroll: newBankroll, activeBets, betHistory } = resolveBets(state, updatedEvents);

      return {
        currentHour: nextHour,
        todaysEvents: updatedEvents,
        bankroll: newBankroll,
        activeBets,
        betHistory,
        autoLiveEventId: newLiveEventWithBet ? newLiveEventWithBet : state.autoLiveEventId,
      };
    }),

  advanceToNextKickoff: () =>
    set((state) => {
      const upcoming = state.todaysEvents
        .filter(e => (e.status === 'upcoming' || e.status === 'live') && e.kickoffHour >= state.currentHour)
        .sort((a, b) => a.kickoffHour - b.kickoffHour);

      if (upcoming.length === 0) {
        return advanceDayLogic(state);
      }

      // We advance hour-by-hour to respect the live flow
      let targetHour = state.currentHour;
      // Find the next event that would change status
      const nextKickoff = state.todaysEvents.find(e => e.status === 'upcoming' && e.kickoffHour >= state.currentHour);
      const nextFinish = state.todaysEvents.find(e => e.status === 'live');
      
      if (nextFinish) {
        targetHour = state.currentHour + 1; // Finish the live match
      } else if (nextKickoff) {
        targetHour = nextKickoff.kickoffHour + 1; // Advance to kickoff + 1 to trigger live status
      } else {
        return advanceDayLogic(state);
      }

      let newLiveEventWithBet: string | null = null;

      // Simulate all transitions
      const updatedEvents = state.todaysEvents.map(event => {
        // Finish live matches
        if (event.status === 'live') {
          Object.entries(event.result!.playerStats).forEach(([pid, log]) => {
            const player = state.playerRegistry[pid];
            if (player) { log.day = state.currentDay; player.gameLogs.push(log); }
          });
          return { ...event, status: 'finished' as const, liveResult: undefined };
        }
        // Start matches at their kickoff
        if (event.status === 'upcoming' && event.kickoffHour < targetHour) {
          const result = runSimulationWithContext(event, state);
          const partialResult = generateLiveResult(event, result);

          if (!newLiveEventWithBet && state.activeBets.some(b => b.selections.some(s => s.eventId === event.id))) {
            newLiveEventWithBet = event.id;
          }

          return { ...event, status: 'live' as const, liveResult: partialResult, result };
        }
        return event;
      });

      const { bankroll: newBankroll, activeBets, betHistory } = resolveBets(state, updatedEvents);

      return {
        currentHour: Math.min(23, targetHour),
        todaysEvents: updatedEvents,
        bankroll: newBankroll,
        activeBets,
        betHistory,
        autoLiveEventId: newLiveEventWithBet ? newLiveEventWithBet : state.autoLiveEventId,
      };
    }),

  advanceDay: () =>
    set((state) => advanceDayLogic(state)),

  // ── BET SLIP ──

  addToSlip: (selection) =>
    set((state) => {
      // Don't add duplicate outcomes
      if (state.betSlip.some(s => s.outcomeId === selection.outcomeId)) {
        // Deselect it
        return { betSlip: state.betSlip.filter(s => s.outcomeId !== selection.outcomeId) };
      }
      // For same event, replace the existing selection from same EVENT completely
      // This prevents conflicting multiples (built-in bet builders are not supported)
      const existingFromSameEvent = state.betSlip.find(s => s.eventId === selection.eventId);
      if (existingFromSameEvent) {
        return { betSlip: [...state.betSlip.filter(s => s.eventId !== selection.eventId), selection] };
      }
      return { betSlip: [...state.betSlip, selection] };
    }),

  removeFromSlip: (outcomeId) =>
    set((state) => ({
      betSlip: state.betSlip.filter(s => s.outcomeId !== outcomeId),
    })),

  clearSlip: () => set({ betSlip: [] }),

  placeBet: (stake) =>
    set((state) => {
      if (stake <= 0 || stake > state.bankroll || state.betSlip.length === 0) return state;

      const isMultiple = state.betSlip.length > 1;
      const totalOdds = state.betSlip.reduce((acc, s) => acc * s.odds, 1);

      // Accumulator bonus
      let bonusPct = 0;
      if (isMultiple) {
        if (state.betSlip.length >= 5) bonusPct = 10;
        else if (state.betSlip.length >= 3) bonusPct = 5;
      }

      const bet: Bet = {
        id: Math.random().toString(36).substring(2, 9),
        selections: [...state.betSlip],
        isMultiple,
        totalOdds: Number(totalOdds.toFixed(2)),
        stake,
        status: 'pending',
        placedOnDay: state.currentDay,
        placedAtHour: state.currentHour,
        bonusPct,
      };

      return {
        bankroll: state.bankroll - stake,
        activeBets: [...state.activeBets, bet],
        betSlip: [],
      };
    }),

  deposit: (amount) =>
    set((state) => {
      if (amount <= 0) return state;
      // Enforce limits based on profile
      const limits: Record<string, number> = { low: 30, medium: 150, high: Infinity };
      const maxDeposit = limits[state.profile] || 150;
      const clamped = Math.min(amount, maxDeposit);
      return { bankroll: state.bankroll + clamped };
    }),

  // ── ODDS BOOST (only in slip now) ──

  useOddsBoost: (outcomeId, _marketId) =>
    set((state) => {
      if (state.oddsBoost.usedToday) return state;

      const updatedSlip = state.betSlip.map(s => {
        if (s.outcomeId === outcomeId) {
          return { ...s, odds: Number((s.odds * (1 + state.oddsBoost.boostPct / 100)).toFixed(2)) };
        }
        return s;
      });

      return {
        betSlip: updatedSlip,
        oddsBoost: { ...state.oddsBoost, usedToday: true },
      };
    }),

  joinPremium: (costPercent) =>
    set((state) => {
    const cost = state.bankroll * (costPercent / 100);
      return {
        bankroll: state.bankroll - cost,
        premium: { isActive: true, costPercent, joinedOnDay: state.currentDay },
      };
    }),

  cancelPremium: () => {
     set(state => {
        if (!state.premium.isActive) return state;
        const joinedOn = state.premium.joinedOnDay || 0;
        const daysActive = state.currentDay - joinedOn;
        // Multa: 10% se cancelar nos primeiros 3 dias, 5% depois
        const penaltyRate = daysActive <= 3 ? 0.10 : 0.05;
        const penaltyAmount = state.bankroll * penaltyRate;
        return {
           premium: { isActive: false, costPercent: 0, joinedOnDay: undefined },
           bankroll: Math.max(0, state.bankroll - penaltyAmount)
        };
     });
  },

  placeOutrightBet: (betData) =>
    set((state) => {
      if (betData.stake <= 0 || betData.stake > state.bankroll) return state;
      const bet: OutrightBet = {
        ...betData,
        id: Math.random().toString(36).substring(2, 9),
        placedOnDay: state.currentDay,
        status: 'pending',
      };
      return {
        bankroll: state.bankroll - betData.stake,
        outrightBets: [...state.outrightBets, bet]
      };
    }),

  resetApp: () => {
    const newSchedule = [...generateCupSchedule(5), ...generateLeagueSchedule(35)];
    const { events, registry } = initDay(1, newSchedule, {});
    set({
      isSetupComplete: false,
      currentDay: 1,
      currentHour: 10,
      bankroll: 0,
      startOfDayBankroll: 0,
      startOfWeekBankroll: 0,
      activeBets: [],
      betHistory: [],
      betSlip: [],
      pastEvents: [],
      favoriteTeams: [],
      premium: { isActive: false, costPercent: 0 },
      todaysEvents: events,
      seasonSchedule: newSchedule,
      outrightBets: [],
      playerRegistry: registry,
      oddsBoost: { id: 'boost', usedToday: false, boostPct: 15 },
      autoLiveEventId: null,
    });
  },
}));

// ── HELPER: Advance Day Logic ──

function advanceDayLogic(state: AppState): Partial<AppState> {
  // Simulate all remaining unfinished events
  const finalizedEvents = state.todaysEvents.map(event => {
    if (event.status !== 'finished') {
      const result = runSimulationWithContext(event, state);
      Object.entries(result.playerStats).forEach(([pid, log]) => {
        const player = state.playerRegistry[pid];
        if (player) {
          log.day = state.currentDay;
          player.gameLogs.push(log);
        }
      });
      return { ...event, status: 'finished' as const, result };
    }
    return event;
  });

  const { bankroll: newBankroll, activeBets, betHistory } = resolveBets(state, finalizedEvents);

  // Premium weekly deduction
  const nextDay = state.currentDay + 1;
  let finalBankroll = newBankroll;
  if (state.premium.isActive && nextDay % 7 === 1 && nextDay > 1) {
    finalBankroll -= finalBankroll * (state.premium.costPercent / 100);
  }

  let newStartOfWeek = state.startOfWeekBankroll;
  if (nextDay % 7 === 1) {
    newStartOfWeek = finalBankroll; // Reset on new week (assuming 7d weeks)
  }

  // Knockout Tie Progression
  const newSchedule = [...state.seasonSchedule];
  finalizedEvents.forEach(event => {
     if (event.isKnockout && event.result) {
        let winnerTeamId: string | null = null;
        
        if (event.leg === 2) {
           // It's the second leg of a tie
           const leg1 = [...state.pastEvents, ...finalizedEvents].find(e => e.tieId === event.tieId && e.leg === 1);
           const aggHome = event.result.homeScore + (leg1?.result?.awayScore || 0);
           const aggAway = event.result.awayScore + (leg1?.result?.homeScore || 0);

           if (aggHome > aggAway) {
              winnerTeamId = event.homeTeam.id;
           } else if (aggAway > aggHome) {
              winnerTeamId = event.awayTeam.id;
           } else if (event.result.penalties) {
              winnerTeamId = event.result.penalties.winner === 'home' ? event.homeTeam.id : event.awayTeam.id;
           }
        } else if (!event.leg && event.tieId) {
           // Single elimination with tieId
           winnerTeamId = event.result.winner === 'home' ? event.homeTeam.id : event.awayTeam.id;
        }

        if (winnerTeamId && event.nextTieId) {
           newSchedule.forEach(sm => {
              if (sm.tieId === event.nextTieId) {
                 if (sm.homeId === 'TBD') sm.homeId = winnerTeamId!;
                 else if (sm.awayId === 'TBD' && sm.homeId !== winnerTeamId) sm.awayId = winnerTeamId!;
              }
           });
        }
     }
  });

  // Evaluate Outrights (Long term bets)
  const evaluatedOutrights = state.outrightBets.map(bet => {
     if (bet.status !== 'pending') return bet;

     // Calculate football stats for target team
     let pts = 0; let wins = 0; let gamesPlayed = 0;
     const allFootballEvents = [...state.pastEvents, ...finalizedEvents].filter(e => e.sport === 'Football' && e.competition?.includes('Campeonato FakeBet'));
     
     allFootballEvents.forEach(e => {
        if (!e.result) return;
        if (e.homeTeam.id === bet.targetId) {
           gamesPlayed++;
           if (e.result.winner === 'home') { wins++; pts += 3; }
           else if (e.result.winner === 'draw') { pts++; }
        } else if (e.awayTeam.id === bet.targetId) {
           gamesPlayed++;
           if (e.result.winner === 'away') { wins++; pts += 3; }
           else if (e.result.winner === 'draw') { pts++; }
        }
     });

     let isResolved = false;
     let isWon = false;

     if (bet.category === 'points_in_first_half') {
         if (gamesPlayed >= 19) {
             isResolved = true;
             isWon = pts >= bet.threshold;
         } else if (pts >= bet.threshold) {
             // Already hit before 19 games finish!
             isResolved = true;
             isWon = true;
         } else {
             // Mathematical impossibility
             const remaining = 19 - gamesPlayed;
             if (pts + remaining * 3 < bet.threshold) {
                 isResolved = true;
                 isWon = false;
             }
         }
     } else if (bet.category === 'points_in_total') {
         if (gamesPlayed >= 38) {
             isResolved = true;
             isWon = pts >= bet.threshold;
         } else if (pts >= bet.threshold) {
             isResolved = true;
             isWon = true;
         } else {
             const remaining = 38 - gamesPlayed;
             if (pts + remaining * 3 < bet.threshold) {
                 isResolved = true;
                 isWon = false;
             }
         }
     } else if (bet.category === 'wins_in_total') {
         if (gamesPlayed >= 38) {
             isResolved = true;
             isWon = wins >= bet.threshold;
         } else if (wins >= bet.threshold) {
             isResolved = true;
             isWon = true;
         } else {
             const remaining = 38 - gamesPlayed;
             if (wins + remaining < bet.threshold) {
                 isResolved = true;
                 isWon = false;
             }
         }
     }

     if (isResolved) {
         if (isWon) finalBankroll += bet.stake * bet.odds;
         return { ...bet, status: (isWon ? 'won' : 'lost') as 'won' | 'lost' };
     }
     return bet;
  });

  // Generate next day
  const { events: nextEvents, registry: nextRegistry } = initDay(nextDay, newSchedule, state.playerRegistry);

  return {
    currentDay: nextDay,
    currentHour: 10,
    bankroll: finalBankroll,
    startOfDayBankroll: finalBankroll,
    startOfWeekBankroll: newStartOfWeek,
    activeBets,
    betHistory,
    outrightBets: evaluatedOutrights,
    pastEvents: [...state.pastEvents, ...finalizedEvents],
    todaysEvents: nextEvents,
    seasonSchedule: newSchedule,
    playerRegistry: nextRegistry,
    oddsBoost: { ...state.oddsBoost, usedToday: false },
  };
}

// ── HELPER: Rastrear Progresso ──
function getProgressForSelection(market: any, sel: BetSelection, result: any) {
  let current = 0; let target = 1;
  const label = sel.outcomeLabel;

  if (market.category === 'goals') {
     const total = result.homeScore + result.awayScore;
     const match = market.name.match(/[\d.]+/);
     if (match) {
        target = Math.ceil(parseFloat(match[0]));
        current = total;
        if (label.startsWith('Mais') && current < target) return `Faltou ${target - current} gol(s)`;
     }
     if (market.name === 'Ambas Marcam' && label === 'Sim') return `Faltou gol de 1 time`;
  } else if (market.category.startsWith('player_')) {
     const stats = result.playerStats[market.playerId!];
     if (market.category === 'player_goals') {
        if (label === 'Sim') return `0 gols marcados`;
     } else if (market.category === 'player_shots') {
        const line = parseInt(market.name.match(/(\d+)\+/)?.[1] || '1');
        current = stats ? stats.shotsOnTarget : 0;
        if (label.includes('Mais') || label.includes('+')) return `Chutou ${current}, meta era ${line}`;
     }
  } else if (market.category === 'corners') {
     const match = market.name.match(/[\d.]+/);
     if (match) {
        target = Math.ceil(parseFloat(match[0]));
        current = result.totalCorners;
        if (label.startsWith('Mais') && current < target) return `Faltou ${target - current} escanteio(s)`;
     }
  }
  return 'Condição não atingida';
}

function resolveBets(state: AppState, events: MatchEvent[]) {
  let bankroll = state.bankroll;
  const newlyResolved: Bet[] = [];
  const stillPending: Bet[] = [];

  state.activeBets.forEach(bet => {
    
    // First, check if ANY selection is already lost based on current finished events.
    let anyLost = false;
    const resolvedSelections = bet.selections.map(sel => {
      const event = events.find(e => e.id === sel.eventId);
      if (event?.status === 'finished' && event.result) {
        const market = event.markets.find(m => m.id === sel.marketId);
        if (!market) {
           anyLost = true;
           return { ...sel, status: 'lost' as const, missReason: 'Mercado inválido' };
        }
        const isWon = resolveMarketOutcome(market, sel.outcomeId, event.result, event);
        if (!isWon) anyLost = true;
        return { 
           ...sel, 
           status: (isWon ? 'won' : 'lost') as 'won'|'lost',
           missReason: !isWon ? getProgressForSelection(market, sel, event.result) : undefined
        };
      }
      return sel;
    });

    if (anyLost) {
       // Abort! The whole multiple is immediately lost.
       newlyResolved.push({
         ...bet,
         selections: resolvedSelections,
         status: 'lost',
         payout: 0
       });
       return;
    }

    // Otherwise, check if ALL selections are resolved
    const allResolvable = resolvedSelections.every(s => s.status === 'won');

    if (!allResolvable && resolvedSelections.some(s => s.status === 'pending')) {
      // It hasn't lost, but still has pending legs
      stillPending.push({ ...bet, selections: resolvedSelections });
      return;
    }

    // If it reaches here without pending legs and no false (meaning all passed):
    const allWon = resolvedSelections.every(s => s.status === 'won');
    const bonusMultiplier = 1 + (bet.bonusPct || 0) / 100;
    const payout = allWon ? bet.stake * bet.totalOdds * bonusMultiplier : 0;

    const resolved: Bet = {
      ...bet,
      selections: resolvedSelections,
      status: allWon ? 'won' : 'lost',
      payout: Number(payout.toFixed(2)),
    };

    if (allWon) bankroll += resolved.payout!;
    newlyResolved.push(resolved);
  });

  return {
    bankroll,
    activeBets: stillPending,
    betHistory: [...state.betHistory, ...newlyResolved],
  };
}

// ── HELPER: Run Simulation With Context ──
function runSimulationWithContext(event: MatchEvent, state: AppState): DetailedMatchResult {
   if (event.isKnockout && event.leg === 2) {
      // Find leg 1 to pass first leg score
      const leg1 = [...state.pastEvents, ...state.todaysEvents].find(e => e.tieId === event.tieId && e.leg === 1);
      if (leg1 && leg1.result) {
         event.firstLegScore = { home: leg1.result.homeScore, away: leg1.result.awayScore };
      }
   }
   return simulateDetailedMatch(event);
}
