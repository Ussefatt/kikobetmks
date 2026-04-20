import React, { useMemo, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { Calendar as CalendarIcon, Trophy, Target, Zap, ChevronLeft, ChevronRight } from 'lucide-react';
import { FOOTBALL_TEAMS_FIXED, BASKETBALL_TEAMS_FIXED, TENNIS_PLAYERS_FIXED } from '../lib/eventGenerator';

const SPORT_ICONS: Record<string, string> = { Football: '⚽', Basketball: '🏀', Tennis: '🎾' };
const SPORT_COLORS: Record<string, string> = { Football: '#3b82f6', Basketball: '#f97316', Tennis: '#84cc16' };
const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const Calendar: React.FC = () => {
  const { seasonSchedule, currentDay, todaysEvents, pastEvents } = useGameStore();
  const [weekOffset, setWeekOffset] = useState(0);

  // Build ALL match data: scheduled football + past/today non-football events
  const allMatches = useMemo(() => {
    type CalMatch = { day: number; sport: string; competition: string; homeName: string; awayName: string; homeEmoji: string; awayEmoji: string; homeScore?: number; awayScore?: number; isDone?: boolean };
    const matches: CalMatch[] = [];

    // 1. From the season schedule (football only, has fixed dates)
    seasonSchedule.forEach(match => {
      const getTeam = (sport: string, id: string) => {
        if (sport === 'Football') return FOOTBALL_TEAMS_FIXED.find(t => t.id === id);
        if (sport === 'Basketball') return BASKETBALL_TEAMS_FIXED.find(t => t.id === id);
        return TENNIS_PLAYERS_FIXED.find(t => t.id === id);
      };
      const h = getTeam(match.sport, match.homeId);
      const a = getTeam(match.sport, match.awayId);
      if (!h && match.homeId !== 'TBD') return;
      matches.push({
        day: match.day,
        sport: match.sport || 'Football',
        competition: match.competition || 'Campeonato',
        homeName: h?.name || 'TBD',
        awayName: a?.name || 'TBD',
        homeEmoji: h?.emoji || '❓',
        awayEmoji: a?.emoji || '❓',
        isDone: match.day < currentDay,
      });
    });

    // 2. From past/today events (includes basketball/tennis)
    [...pastEvents, ...todaysEvents].forEach(ev => {
      // Don't duplicate football events already in schedule
      if (ev.sport === 'Football') return;
      const isDone = ev.status === 'finished';
      matches.push({
        day: ev.day,
        sport: ev.sport,
        competition: ev.sport === 'Basketball' ? 'FakeBet Basketball League' : 'FakeBet Tennis Open',
        homeName: ev.homeTeam.name,
        awayName: ev.awayTeam.name,
        homeEmoji: '',
        awayEmoji: '',
        homeScore: isDone ? ev.result?.homeScore : undefined,
        awayScore: isDone ? ev.result?.awayScore : undefined,
        isDone,
      });
    });

    return matches;
  }, [seasonSchedule, currentDay, pastEvents, todaysEvents]);

  // Current week window
  const weekStart = Math.max(1, currentDay + weekOffset * 7);
  const weekEnd = weekStart + 6;
  const weekDays = Array.from({ length: 7 }, (_, i) => weekStart + i).filter(d => d >= 1 && d <= 90);

  const matchesByDay = useMemo(() => {
    const groups: Record<number, typeof allMatches> = {};
    allMatches.forEach(m => {
      if (m.day >= weekStart && m.day <= weekEnd) {
        if (!groups[m.day]) groups[m.day] = [];
        groups[m.day].push(m);
      }
    });
    return groups;
  }, [allMatches, weekStart, weekEnd]);

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <CalendarIcon size={22} style={{ color: 'var(--accent)' }} /> Calendário da Temporada
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
          Agenda completa de todos os torneios — Futebol, Basquete e Tênis.
        </p>
      </div>

      {/* Week Navigation */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '1rem', padding: '0.5rem 0.75rem',
        background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-lg)',
        border: '1px solid rgba(255,255,255,0.04)',
      }}>
        <button onClick={() => setWeekOffset(w => w - 1)} className="btn btn-ghost" style={{ padding: '0.375rem' }} disabled={weekStart <= 1}>
          <ChevronLeft size={18} />
        </button>
        <div style={{ fontWeight: 700, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono">Dia {weekStart}</span>
          <span style={{ color: 'var(--text-muted)' }}>—</span>
          <span className="mono">Dia {Math.min(90, weekEnd)}</span>
        </div>
        <button onClick={() => setWeekOffset(w => w + 1)} className="btn btn-ghost" style={{ padding: '0.375rem' }} disabled={weekEnd >= 90}>
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Days Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {weekDays.map(day => {
          const isPast = day < currentDay;
          const isToday = day === currentDay;
          const isFuture = day > currentDay;
          const dayMatches = matchesByDay[day] || [];
          const dayName = DAY_NAMES[day % 7];

          return (
            <div key={day} className="card" style={{
              overflow: 'hidden', padding: 0,
              borderLeft: isToday ? '3px solid var(--primary)' : isPast ? '3px solid rgba(255,255,255,0.04)' : '3px solid rgba(255,255,255,0.06)',
              opacity: isPast ? 0.5 : 1,
            }}>
              {/* Day Header */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.625rem 1rem',
                background: isToday ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.015)',
                borderBottom: '1px solid rgba(255,255,255,0.04)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 'var(--r-md)',
                    background: isToday ? 'var(--primary)' : 'rgba(255,255,255,0.04)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: '0.875rem',
                    color: isToday ? 'white' : 'var(--text-muted)',
                  }}>
                    {day}
                  </div>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: '0.875rem', color: isToday ? 'var(--primary-light)' : 'var(--text-primary)' }}>
                      {dayName}
                    </span>
                    {isToday && <span style={{ fontSize: '0.625rem', color: 'var(--primary-light)', marginLeft: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>HOJE</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {isPast && <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Encerrado</span>}
                  {dayMatches.length > 0 && (
                    <span className="mono" style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                      {dayMatches.length} jogo{dayMatches.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Day Matches */}
              {dayMatches.length === 0 ? (
                <div style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Sem jogos programados
                </div>
              ) : (
                <div style={{ padding: '0.375rem 0.5rem' }}>
                  {dayMatches.map((m, idx) => (
                    <div key={idx} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '0.5rem 0.625rem', borderRadius: 'var(--r-sm)',
                      borderBottom: idx < dayMatches.length - 1 ? '1px solid rgba(255,255,255,0.02)' : 'none',
                    }}>
                      {/* Sport + Competition */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 180 }}>
                        <span style={{
                          width: 26, height: 26, borderRadius: 'var(--r-sm)',
                          background: `${SPORT_COLORS[m.sport] || '#888'}15`,
                          border: `1px solid ${SPORT_COLORS[m.sport] || '#888'}30`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.75rem',
                        }}>
                          {SPORT_ICONS[m.sport] || '🏟️'}
                        </span>
                        <div>
                          <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: SPORT_COLORS[m.sport] || '#888' }}>
                            {m.competition}
                          </span>
                        </div>
                      </div>

                      {/* Matchup */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.8125rem', textAlign: 'right', flex: 1 }}>
                          {m.homeEmoji} {m.homeName}
                        </span>
                        {m.isDone && m.homeScore !== undefined ? (
                          <span className="mono" style={{ fontWeight: 800, fontSize: '0.875rem', minWidth: 50, textAlign: 'center', color: 'var(--text-primary)' }}>
                            {m.homeScore} — {m.awayScore}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600, minWidth: 30, textAlign: 'center' }}>vs</span>
                        )}
                        <span style={{ fontWeight: 700, fontSize: '0.8125rem', textAlign: 'left', flex: 1 }}>
                          {m.awayEmoji} {m.awayName}
                        </span>
                      </div>

                      {/* Status icon */}
                      <div style={{ width: 30, display: 'flex', justifyContent: 'flex-end' }}>
                        {m.isDone && <span style={{ fontSize: '0.625rem', color: 'var(--success)' }}>✓</span>}
                        {isToday && !m.isDone && <Zap size={12} style={{ color: 'var(--warning)' }} />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Season Info */}
      <div className="card" style={{ marginTop: '1.5rem', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
        <div>
          <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 4 }}>Dia Atual</div>
          <span className="mono" style={{ fontWeight: 800, fontSize: '1.125rem', color: 'var(--primary-light)' }}>{currentDay}/90</span>
        </div>
        <div>
          <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 4 }}>⚽ Campeonato</div>
          <span className="mono" style={{ fontWeight: 800, fontSize: '1.125rem' }}>14 Rodadas</span>
        </div>
        <div>
          <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 4 }}>🏆 Copa</div>
          <span className="mono" style={{ fontWeight: 800, fontSize: '1.125rem' }}>Mata-Mata</span>
        </div>
        <div>
          <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 4 }}>Progresso</div>
          <div className="progress-bar" style={{ width: 80, height: 6 }}>
            <div className="progress-bar-fill" style={{ width: `${(currentDay / 90) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;
