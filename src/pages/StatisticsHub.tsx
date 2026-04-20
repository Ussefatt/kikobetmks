import React, { useMemo, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import type { Player } from '../lib/types';
import { Activity, Trophy, TrendingUp, Medal, Swords, Filter, ChevronDown } from 'lucide-react';
import { FOOTBALL_TEAMS_FIXED, BASKETBALL_TEAMS_FIXED } from '../lib/eventGenerator';

type StatFilter = 'goals' | 'assists' | 'shots' | 'fouls' | 'cards' | 'points' | 'aces';
type StatsTab = 'classificacao' | 'jogadores' | 'copa' | 'apostas';

const STAT_FILTERS: { key: StatFilter; label: string; emoji: string; sport?: string }[] = [
  { key: 'goals', label: 'Gols', emoji: '⚽' },
  { key: 'assists', label: 'Assistências', emoji: '🤝' },
  { key: 'shots', label: 'Chutes no Gol', emoji: '🎯' },
  { key: 'fouls', label: 'Faltas', emoji: '💥' },
  { key: 'cards', label: 'Cartões', emoji: '🟨' },
  { key: 'points', label: 'Pontos (Basquete)', emoji: '🏀', sport: 'Basketball' },
  { key: 'aces', label: 'Aces (Tênis)', emoji: '🎾', sport: 'Tennis' },
];

const StatisticsHub: React.FC = () => {
  const { pastEvents, betHistory, playerRegistry, seasonSchedule, todaysEvents } = useGameStore();
  const [activeTab, setActiveTab] = useState<StatsTab>('classificacao');
  const [statFilter, setStatFilter] = useState<StatFilter>('goals');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [compFilter, setCompFilter] = useState<string>('all');

  // Build player → team mapping
  const playerTeamMap = useMemo(() => {
    const map: Record<string, { teamName: string; teamId: string; position: string }> = {};
    const allEvents = [...pastEvents, ...todaysEvents];
    allEvents.forEach(ev => {
      ev.homeTeam.players.forEach(p => {
        if (!map[p.id]) map[p.id] = { teamName: ev.homeTeam.name, teamId: ev.homeTeam.id, position: p.position };
      });
      ev.awayTeam.players.forEach(p => {
        if (!map[p.id]) map[p.id] = { teamName: ev.awayTeam.name, teamId: ev.awayTeam.id, position: p.position };
      });
    });
    return map;
  }, [pastEvents, todaysEvents]);

  // Get unique teams for filtering
  const allTeamsForFilter = useMemo(() => {
    const set = new Map<string, string>();
    Object.values(playerTeamMap).forEach(v => set.set(v.teamId, v.teamName));
    return Array.from(set.entries()).map(([id, name]) => ({ id, name }));
  }, [playerTeamMap]);

  // ── Football league standings ──
  const footballLog = useMemo(() => {
    const teams: Record<string, { name: string; pts: number; p: number; w: number; d: number; l: number; gf: number; ga: number; form: ('W'|'D'|'L')[] }> = {};
    pastEvents.filter(e => e.sport === 'Football' && e.competition === 'Campeonato FakeBet' && e.result).forEach(event => {
      const { homeTeam, awayTeam, result } = event;
      if (!teams[homeTeam.id]) teams[homeTeam.id] = { name: homeTeam.name, pts: 0, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, form: [] };
      if (!teams[awayTeam.id]) teams[awayTeam.id] = { name: awayTeam.name, pts: 0, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, form: [] };
      const h = teams[homeTeam.id], a = teams[awayTeam.id];
      h.p++; a.p++;
      h.gf += result!.homeScore; h.ga += result!.awayScore;
      a.gf += result!.awayScore; a.ga += result!.homeScore;
      if (result!.winner === 'home') { h.w++; h.pts += 3; a.l++; h.form.push('W'); a.form.push('L'); }
      else if (result!.winner === 'away') { a.w++; a.pts += 3; h.l++; h.form.push('L'); a.form.push('W'); }
      else { h.d++; h.pts++; a.d++; a.pts++; h.form.push('D'); a.form.push('D'); }
    });
    return Object.values(teams).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga));
  }, [pastEvents]);

  // ── Player Ranking (filterable) ──
  const playerRanking = useMemo(() => {
    const allPlayers = Object.values(playerRegistry);
    return allPlayers.map(p => {
      const totalGoals = p.gameLogs.reduce((a, l) => a + l.goals, 0);
      const totalAssists = p.gameLogs.reduce((a, l) => a + l.assists, 0);
      const totalSOT = p.gameLogs.reduce((a, l) => a + l.shotsOnTarget, 0);
      const totalFouls = p.gameLogs.reduce((a, l) => a + l.foulsCommitted, 0);
      const totalCards = p.gameLogs.reduce((a, l) => a + l.yellowCards + l.redCards, 0);
      const totalPoints = p.gameLogs.reduce((a, l) => a + (l.points || 0), 0);
      const totalAces = p.gameLogs.reduce((a, l) => a + (l.aces || 0), 0);
      const info = playerTeamMap[p.id];
      return {
        id: p.id, name: p.name, games: p.gameLogs.length,
        goals: totalGoals, assists: totalAssists, shots: totalSOT,
        fouls: totalFouls, cards: totalCards, points: totalPoints, aces: totalAces,
        teamName: info?.teamName || '—', teamId: info?.teamId || '', position: info?.position || '—',
      };
    }).filter(p => p.games > 0);
  }, [playerRegistry, playerTeamMap]);

  const sortedPlayers = useMemo(() => {
    let list = [...playerRanking];
    // Apply team filter
    if (teamFilter !== 'all') {
      list = list.filter(p => p.teamId === teamFilter);
    }
    // Apply competition filter (loosely — football = fb_ prefix, basketball = bb_)
    if (compFilter === 'Football') {
      list = list.filter(p => p.teamId.startsWith('fb_'));
    } else if (compFilter === 'Basketball') {
      list = list.filter(p => p.teamId.startsWith('bb_'));
    } else if (compFilter === 'Tennis') {
      list = list.filter(p => p.teamId.startsWith('tn_'));
    }
    return list.sort((a, b) => {
      const valA = a[statFilter] as number;
      const valB = b[statFilter] as number;
      return valB - valA;
    }).slice(0, 20);
  }, [playerRanking, statFilter, teamFilter, compFilter]);

  // ── Cup Bracket ──
  const cupBracket = useMemo(() => {
    const cupMatches = seasonSchedule.filter((s: any) => s.competition?.includes('Copa FakeBet'));
    const cupEvents = pastEvents.filter(e => e.competition?.includes('Copa FakeBet'));

    type TieInfo = { tieId: string; round: string; leg1?: any; leg2?: any; homeName: string; awayName: string; agg: [number, number]; winner?: string };
    const ties: Record<string, TieInfo> = {};

    cupMatches.forEach((m: any) => {
      if (!m.tieId) return;
      if (!ties[m.tieId]) {
        ties[m.tieId] = {
          tieId: m.tieId, round: m.competition.includes('Quartas') ? 'Quartas' : 'Semi',
          homeName: '', awayName: '', agg: [0, 0],
        };
      }
    });

    cupMatches.forEach((m: any) => {
      if (!m.tieId) return;
      const tie = ties[m.tieId];
      const ev = cupEvents.find(e => e.id === m.id);

      if (m.leg === 1) {
        const h = FOOTBALL_TEAMS_FIXED.find(t => t.id === m.homeId);
        const a = FOOTBALL_TEAMS_FIXED.find(t => t.id === m.awayId);
        tie.homeName = h ? `${h.emoji} ${h.name}` : m.homeId;
        tie.awayName = a ? `${a.emoji} ${a.name}` : m.awayId;
        if (ev?.result) {
          tie.leg1 = { home: ev.result.homeScore, away: ev.result.awayScore };
          tie.agg[0] += ev.result.homeScore;
          tie.agg[1] += ev.result.awayScore;
        }
      } else if (m.leg === 2) {
        if (ev?.result) {
          tie.leg2 = { home: ev.result.homeScore, away: ev.result.awayScore };
          tie.agg[0] += ev.result.awayScore;
          tie.agg[1] += ev.result.homeScore;
        }
      }

      if (tie.leg1 && tie.leg2) {
        tie.winner = tie.agg[0] > tie.agg[1] ? tie.homeName : tie.agg[1] > tie.agg[0] ? tie.awayName : (Math.random() > 0.5 ? tie.homeName : tie.awayName);
      }
    });

    const finalMatch = cupMatches.find((m: any) => m.id === 'cup_final');
    const finalEvent = cupEvents.find(e => e.id === 'cup_final');

    return { ties: Object.values(ties), finalMatch, finalEvent };
  }, [seasonSchedule, pastEvents]);

  // ── Betting Stats ──
  const bettingStats = useMemo(() => {
    const won = betHistory.filter(b => b.status === 'won');
    const lost = betHistory.filter(b => b.status === 'lost');
    const totalStaked = betHistory.reduce((s, b) => s + b.stake, 0);
    const totalReturns = won.reduce((s, b) => s + (b.payout || 0), 0);
    return {
      totalBets: betHistory.length, won: won.length, lost: lost.length,
      totalStaked, totalReturns,
      roi: totalStaked > 0 ? ((totalReturns - totalStaked) / totalStaked) * 100 : 0,
    };
  }, [betHistory]);

  const formatMoney = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const tabStyle = (tab: StatsTab) => ({
    padding: '0.5rem 1rem', borderRadius: 'var(--r-full)', fontSize: '0.75rem', fontWeight: 700 as const,
    cursor: 'pointer' as const, border: 'none',
    background: activeTab === tab ? 'var(--primary)' : 'rgba(255,255,255,0.04)',
    color: activeTab === tab ? 'white' : 'var(--text-muted)',
    transition: 'all 0.2s ease',
  });

  // Form render helper
  const renderForm = (form: ('W'|'D'|'L')[]) => {
    const last5 = form.slice(-5);
    return (
      <div style={{ display: 'flex', gap: 3 }}>
        {last5.map((r, i) => (
          <span key={i} style={{
            width: 18, height: 18, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.55rem', fontWeight: 800, color: 'white',
            background: r === 'W' ? 'var(--success)' : r === 'D' ? '#6b7280' : 'var(--danger)',
          }}>
            {r}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="animate-fade-up">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <Activity size={24} style={{ color: 'var(--primary-light)' }} /> Central de Estatísticas
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>Dados de todos os eventos simulados.</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button style={tabStyle('classificacao')} onClick={() => setActiveTab('classificacao')}>📊 Classificação</button>
        <button style={tabStyle('jogadores')} onClick={() => setActiveTab('jogadores')}>👤 Jogadores</button>
        <button style={tabStyle('copa')} onClick={() => setActiveTab('copa')}>🏆 Copa FakeBet</button>
        <button style={tabStyle('apostas')} onClick={() => setActiveTab('apostas')}>🎰 Apostas</button>
      </div>

      {/* ══ TAB: Classificação ══ */}
      {activeTab === 'classificacao' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {footballLog.length > 0 && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '0.875rem 1.25rem', background: 'rgba(34,197,94,0.06)', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '1.125rem' }}>⚽</span>
                <div><h3 style={{ fontSize: '0.875rem', fontWeight: 700 }}>Campeonato FakeBet</h3><p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{footballLog.length} clubes</p></div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table"><thead><tr>
                  <th style={{ width: 40, textAlign: 'center' }}>#</th><th style={{ textAlign: 'left' }}>Clube</th>
                  <th style={{ textAlign: 'center', color: 'var(--primary-light)' }}>PTS</th><th style={{ textAlign: 'center' }}>J</th>
                  <th style={{ textAlign: 'center' }}>V</th><th style={{ textAlign: 'center' }}>E</th><th style={{ textAlign: 'center' }}>D</th>
                  <th style={{ textAlign: 'center' }}>GP</th><th style={{ textAlign: 'center' }}>GC</th><th style={{ textAlign: 'center' }}>SG</th>
                  <th style={{ textAlign: 'center' }}>Forma</th>
                </tr></thead><tbody>
                  {footballLog.map((t, i) => {
                    const sg = t.gf - t.ga;
                    return (<tr key={t.name}>
                      <td style={{ textAlign: 'center', color: i < 4 ? 'var(--success)' : 'var(--text-muted)', fontWeight: 700 }}>{i + 1}</td>
                      <td style={{ textAlign: 'left', fontWeight: 700 }}>{t.name}</td>
                      <td className="mono" style={{ textAlign: 'center', fontWeight: 800, color: 'var(--primary-light)' }}>{t.pts}</td>
                      <td className="mono" style={{ textAlign: 'center' }}>{t.p}</td>
                      <td className="mono" style={{ textAlign: 'center', color: 'var(--success)' }}>{t.w}</td>
                      <td className="mono" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{t.d}</td>
                      <td className="mono" style={{ textAlign: 'center', color: 'var(--danger)' }}>{t.l}</td>
                      <td className="mono" style={{ textAlign: 'center' }}>{t.gf}</td>
                      <td className="mono" style={{ textAlign: 'center' }}>{t.ga}</td>
                      <td className="mono" style={{ textAlign: 'center', fontWeight: 700, color: sg > 0 ? 'var(--success)' : sg < 0 ? 'var(--danger)' : 'var(--text-muted)' }}>{sg > 0 ? `+${sg}` : sg}</td>
                      <td style={{ textAlign: 'center' }}>{renderForm(t.form)}</td>
                    </tr>);
                  })}
                </tbody></table>
              </div>
            </div>
          )}

          {footballLog.length === 0 && (
            <div className="card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)' }}>Sem dados do campeonato ainda. Avance alguns dias.</p>
            </div>
          )}
        </div>
      )}

      {/* ══ TAB: Jogadores ══ */}
      {activeTab === 'jogadores' && (
        <div>
          {/* Filter buttons */}
          <div style={{ display: 'flex', gap: 6, marginBottom: '0.75rem', flexWrap: 'wrap' }}>
            {STAT_FILTERS.map(f => (
              <button key={f.key} onClick={() => setStatFilter(f.key)} style={{
                padding: '0.375rem 0.75rem', borderRadius: 'var(--r-full)', fontSize: '0.6875rem', fontWeight: 600,
                cursor: 'pointer', border: 'none',
                background: statFilter === f.key ? 'var(--primary)' : 'rgba(255,255,255,0.04)',
                color: statFilter === f.key ? 'white' : 'var(--text-muted)',
              }}>
                {f.emoji} {f.label}
              </button>
            ))}
          </div>

          {/* Team + Competition Selectors */}
          <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
            <select
              value={teamFilter} onChange={e => setTeamFilter(e.target.value)}
              style={{
                padding: '0.375rem 0.75rem', borderRadius: 'var(--r-md)', fontSize: '0.75rem', fontWeight: 600,
                background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)',
                border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer',
              }}
            >
              <option value="all">Todos os Times</option>
              {allTeamsForFilter.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>

            <select
              value={compFilter} onChange={e => setCompFilter(e.target.value)}
              style={{
                padding: '0.375rem 0.75rem', borderRadius: 'var(--r-md)', fontSize: '0.75rem', fontWeight: 600,
                background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)',
                border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer',
              }}
            >
              <option value="all">Todas as Competições</option>
              <option value="Football">⚽ Futebol</option>
              <option value="Basketball">🏀 Basquete</option>
              <option value="Tennis">🎾 Tênis</option>
            </select>
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '0.875rem 1.25rem', background: 'rgba(99,102,241,0.06)', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Filter size={16} style={{ color: 'var(--primary-light)' }} />
              <div>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700 }}>Ranking — {STAT_FILTERS.find(f => f.key === statFilter)?.label}</h3>
                <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Top 20 jogadores por {STAT_FILTERS.find(f => f.key === statFilter)?.label.toLowerCase()}</p>
              </div>
            </div>
            {sortedPlayers.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Sem dados para este filtro.</div>
            ) : (
              <div style={{ padding: '0.5rem' }}>
                {sortedPlayers.map((p, i) => {
                  const val = p[statFilter] as number;
                  if (val === 0) return null;
                  const isDef = ['CB', 'LB', 'RB', 'CDM'].includes(p.position);
                  const isAtt = ['ST', 'LW', 'RW'].includes(p.position);
                  const posColor = p.position === 'GK' ? '#f97316' : isDef ? '#3b82f6' : isAtt ? '#ef4444' : '#10b981';
                  return (
                    <div key={p.id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '0.625rem 0.875rem', borderRadius: 'var(--r-sm)',
                      borderBottom: '1px solid rgba(255,255,255,0.02)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{
                          width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 800, fontSize: '0.75rem',
                          background: i === 0 ? 'rgba(245,158,11,0.15)' : i === 1 ? 'rgba(156,163,175,0.1)' : i === 2 ? 'rgba(180,83,9,0.1)' : 'rgba(255,255,255,0.03)',
                          color: i === 0 ? 'var(--warning)' : i === 1 ? '#9ca3af' : i === 2 ? '#b45309' : 'var(--text-muted)',
                        }}>{i + 1}</span>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.8125rem' }}>{p.name}</span>
                            <span style={{
                              fontSize: '0.55rem', fontWeight: 800, padding: '1px 5px', borderRadius: 3,
                              background: `${posColor}20`, color: posColor, textTransform: 'uppercase',
                            }}>
                              {p.position}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 1 }}>
                            <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)' }}>{p.teamName}</span>
                            <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)', opacity: 0.6 }}>·</span>
                            <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)' }}>{p.games} jogos</span>
                          </div>
                        </div>
                      </div>
                      <span className="mono" style={{ fontWeight: 800, fontSize: '1.125rem', color: 'var(--primary-light)' }}>{val}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ TAB: Copa FakeBet (Bracket) ══ */}
      {activeTab === 'copa' && (
        <div>
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              🏆 Chave da Copa FakeBet
            </h3>

            {cupBracket.ties.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>A copa ainda não começou. Avance os dias.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Quartas */}
                <div>
                  <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Quartas de Final</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 8 }}>
                    {cupBracket.ties.filter(t => t.round === 'Quartas').map(tie => (
                      <div key={tie.tieId} style={{
                        padding: '0.75rem 1rem', borderRadius: 'var(--r-md)',
                        background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: '0.8125rem' }}>{tie.homeName || 'TBD'}</span>
                          <span className="mono" style={{ fontWeight: 800, fontSize: '0.875rem', color: tie.agg[0] > tie.agg[1] ? 'var(--success)' : '' }}>
                            {tie.leg1 ? tie.agg[0] : '—'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: '0.8125rem' }}>{tie.awayName || 'TBD'}</span>
                          <span className="mono" style={{ fontWeight: 800, fontSize: '0.875rem', color: tie.agg[1] > tie.agg[0] ? 'var(--success)' : '' }}>
                            {tie.leg1 ? tie.agg[1] : '—'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, fontSize: '0.625rem', color: 'var(--text-muted)' }}>
                          <span>Ida: {tie.leg1 ? `${tie.leg1.home}–${tie.leg1.away}` : 'Pendente'}</span>
                          <span>Volta: {tie.leg2 ? `${tie.leg2.home}–${tie.leg2.away}` : 'Pendente'}</span>
                        </div>
                        {tie.winner && (
                          <div style={{ marginTop: 6, fontSize: '0.6875rem', fontWeight: 700, color: 'var(--success)' }}>
                            ✓ Classificado: {tie.winner}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Semis */}
                {cupBracket.ties.some(t => t.round === 'Semi') && (
                  <div>
                    <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Semifinais</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 8 }}>
                      {cupBracket.ties.filter(t => t.round === 'Semi').map(tie => (
                        <div key={tie.tieId} style={{
                          padding: '0.75rem 1rem', borderRadius: 'var(--r-md)',
                          background: 'rgba(245,158,11,0.04)', border: '1px solid rgba(245,158,11,0.12)',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.8125rem' }}>{tie.homeName || 'A definir'}</span>
                            <span className="mono" style={{ fontWeight: 800 }}>{tie.leg1 ? tie.agg[0] : '—'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.8125rem' }}>{tie.awayName || 'A definir'}</span>
                            <span className="mono" style={{ fontWeight: 800 }}>{tie.leg1 ? tie.agg[1] : '—'}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 8, fontSize: '0.625rem', color: 'var(--text-muted)' }}>
                            <span>Ida: {tie.leg1 ? `${tie.leg1.home}–${tie.leg1.away}` : 'Pendente'}</span>
                            <span>Volta: {tie.leg2 ? `${tie.leg2.home}–${tie.leg2.away}` : 'Pendente'}</span>
                          </div>
                          {tie.winner && (
                            <div style={{ marginTop: 6, fontSize: '0.6875rem', fontWeight: 700, color: 'var(--success)' }}>
                              ✓ Classificado: {tie.winner}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Final */}
                <div>
                  <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--warning)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>🏆 Final</h4>
                  <div style={{
                    padding: '1rem 1.25rem', borderRadius: 'var(--r-md)',
                    background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)',
                    textAlign: 'center',
                  }}>
                    {cupBracket.finalEvent?.result ? (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
                          <span style={{ fontWeight: 800, fontSize: '1.125rem' }}>{cupBracket.finalEvent.homeTeam.name}</span>
                          <span className="mono" style={{ fontWeight: 900, fontSize: '1.5rem' }}>
                            {cupBracket.finalEvent.result.homeScore} — {cupBracket.finalEvent.result.awayScore}
                          </span>
                          <span style={{ fontWeight: 800, fontSize: '1.125rem' }}>{cupBracket.finalEvent.awayTeam.name}</span>
                        </div>
                        <div style={{ marginTop: 8, fontSize: '0.75rem', fontWeight: 700, color: 'var(--warning)' }}>
                          🏆 Campeão: {cupBracket.finalEvent.result.winner === 'home' ? cupBracket.finalEvent.homeTeam.name : cupBracket.finalEvent.awayTeam.name}
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>A definir — Aguardando semifinais</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ TAB: Apostas ══ */}
      {activeTab === 'apostas' && (
        <div>
          {bettingStats.totalBets > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {[
                  { label: 'Total Apostas', value: bettingStats.totalBets, icon: <Swords size={16} />, color: 'var(--primary-light)' },
                  { label: 'Acertos', value: bettingStats.won, icon: <Trophy size={16} />, color: 'var(--success)' },
                  { label: 'Erros', value: bettingStats.lost, icon: <TrendingUp size={16} style={{ transform: 'scaleY(-1)' }} />, color: 'var(--danger)' },
                  { label: 'ROI', value: `${bettingStats.roi.toFixed(1)}%`, icon: <Medal size={16} />, color: bettingStats.roi >= 0 ? 'var(--success)' : 'var(--danger)' },
                ].map(card => (
                  <div key={card.label} className="card" style={{ padding: '1rem' }}>
                    <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: card.color }}>{card.icon}</span> {card.label}
                    </div>
                    <span className="mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: card.color }}>{card.value}</span>
                  </div>
                ))}
              </div>

              <div className="card" style={{ padding: '1.25rem' }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.75rem' }}>Financeiro</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Total Apostado</div>
                    <span className="mono" style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{formatMoney(bettingStats.totalStaked)}</span>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Total Recebido</div>
                    <span className="mono" style={{ fontWeight: 800, color: 'var(--success)' }}>{formatMoney(bettingStats.totalReturns)}</span>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.625rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Lucro/Prejuízo</div>
                    <span className="mono" style={{ fontWeight: 800, color: bettingStats.totalReturns - bettingStats.totalStaked >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {formatMoney(bettingStats.totalReturns - bettingStats.totalStaked)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)' }}>Faça algumas apostas para ver os dados aqui.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StatisticsHub;
