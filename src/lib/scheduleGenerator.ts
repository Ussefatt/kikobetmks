import { FOOTBALL_TEAMS_FIXED } from './eventGenerator';
import type { EventSport } from './types';

export interface ScheduledMatch {
  id: string;
  day: number;
  sport: EventSport;
  competition: string;
  homeId: string;
  awayId: string;
  isKnockout?: boolean;
  leg?: 1 | 2;           // 1 = ida, 2 = volta
  tieId?: string;        // groups two legs together
  nextTieId?: string;    // which tie the winner advances to
}

export function generateLeagueSchedule(startDay: number): ScheduledMatch[] {
  const schedule: ScheduledMatch[] = [];
  const teams = FOOTBALL_TEAMS_FIXED.map(t => t.id);
  const n = teams.length;
  
  for (let round = 0; round < (n - 1) * 2; round++) {
    const isSecondHalf = round >= (n - 1);
    const roundIdx = round % (n - 1);
    const matchDay = startDay + (round * 4);
    
    for (let match = 0; match < n / 2; match++) {
      const homeIdx = (roundIdx + match) % (n - 1);
      let awayIdx = (n - 1 - match + roundIdx) % (n - 1);
      
      if (match === 0) {
        awayIdx = n - 1;
      }
      
      let homeId = teams[homeIdx];
      let awayId = teams[awayIdx];
      
      if (isSecondHalf) {
        const temp = homeId;
        homeId = awayId;
        awayId = temp;
      }

      if (match === 0 && roundIdx % 2 === 1) {
        const temp = homeId;
        homeId = awayId;
        awayId = temp;
      }

      schedule.push({
        id: `league_${round}_${match}`,
        day: matchDay,
        sport: 'Football',
        competition: 'Campeonato FakeBet',
        homeId,
        awayId,
      });
    }
  }
  
  return schedule;
}

export function generateCupSchedule(startDay: number): ScheduledMatch[] {
  const schedule: ScheduledMatch[] = [];
  const cupTeams = [...FOOTBALL_TEAMS_FIXED].sort(() => Math.random() - 0.5);
  
  // ── QUARTAS DE FINAL (ida e volta) ──
  // Leg 1 (ida): startDay.  Leg 2 (volta): startDay + 3
  for (let i = 0; i < 4; i++) {
    const tieId = `cup_qf_tie_${i}`;
    const nextTieId = `cup_sf_tie_${Math.floor(i / 2)}`;

    // Ida
    schedule.push({
      id: `cup_qf_${i}_leg1`,
      day: startDay,
      sport: 'Football',
      competition: 'Copa FakeBet - Quartas (Ida)',
      homeId: cupTeams[i * 2].id,
      awayId: cupTeams[i * 2 + 1].id,
      isKnockout: true,
      leg: 1,
      tieId,
      nextTieId,
    });

    // Volta (mandos invertidos)
    schedule.push({
      id: `cup_qf_${i}_leg2`,
      day: startDay + 3,
      sport: 'Football',
      competition: 'Copa FakeBet - Quartas (Volta)',
      homeId: cupTeams[i * 2 + 1].id,
      awayId: cupTeams[i * 2].id,
      isKnockout: true,
      leg: 2,
      tieId,
      nextTieId,
    });
  }

  // ── SEMIFINAL (ida e volta) ──
  // Leg 1: startDay + 8.  Leg 2: startDay + 11
  for (let i = 0; i < 2; i++) {
    const tieId = `cup_sf_tie_${i}`;
    const nextTieId = `cup_final_tie`;

    schedule.push({
      id: `cup_sf_${i}_leg1`,
      day: startDay + 8,
      sport: 'Football',
      competition: 'Copa FakeBet - Semi (Ida)',
      homeId: 'TBD',
      awayId: 'TBD',
      isKnockout: true,
      leg: 1,
      tieId,
      nextTieId,
    });

    schedule.push({
      id: `cup_sf_${i}_leg2`,
      day: startDay + 11,
      sport: 'Football',
      competition: 'Copa FakeBet - Semi (Volta)',
      homeId: 'TBD',
      awayId: 'TBD',
      isKnockout: true,
      leg: 2,
      tieId,
      nextTieId,
    });
  }

  // ── FINAL (jogo único) ──
  schedule.push({
    id: `cup_final`,
    day: startDay + 16,
    sport: 'Football',
    competition: 'Copa FakeBet - FINAL',
    homeId: 'TBD',
    awayId: 'TBD',
    isKnockout: true,
  });

  return schedule;
}
