import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import type { Market, MarketCategory, PlayerGameLog, MatchEvent, EventSport } from '../lib/types';
import { ArrowLeft, CheckCircle2, TrendingUp, ChevronDown, ChevronUp, Radio, BarChart2, Activity, Users } from 'lucide-react';

const CATEGORY_GROUPS: { label: string; emoji: string; categories: MarketCategory[] }[] = [
  { label: 'Resultado', emoji: '🏆', categories: ['match_result'] },
  { label: 'Gols', emoji: '⚽', categories: ['goals'] },
  { label: 'Cartões', emoji: '🟨', categories: ['match_cards', 'manager_cards'] },
  { label: '1º / 2º Tempo', emoji: '⏱️', categories: ['half_time'] },
  { label: 'Escanteios', emoji: '📐', categories: ['corners'] },
  { label: 'Chutes', emoji: '🎯', categories: ['team_shots'] },
  { label: 'Jogador — Gols', emoji: '🎯', categories: ['player_goals'] },
  { label: 'Jogador — Chutes', emoji: '🔫', categories: ['player_shots'] },
  { label: 'Jogador — Cartões', emoji: '🟨', categories: ['player_cards'] },
  { label: 'Jogador — Faltas', emoji: '💥', categories: ['player_fouls'] },
  { label: 'Jogador — Assistências', emoji: '🤝', categories: ['player_assists'] },
  { label: 'Pontos', emoji: '🏀', categories: ['points'] },
  { label: 'Jogador — Pontos', emoji: '🏀', categories: ['player_points'] },
  { label: 'Sets', emoji: '🎾', categories: ['sets'] },
  { label: 'Games', emoji: '🎾', categories: ['games'] },
  { label: 'Aces', emoji: '🎾', categories: ['aces'] },
];

const SPORT_COLORS: Record<EventSport, string> = { Football: '#3b82f6', Basketball: '#f97316', Tennis: '#84cc16' };

type PostMatchTab = 'resumo' | 'estatisticas' | 'analise';

const MatchDetail: React.FC = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { todaysEvents, pastEvents, addToSlip, betSlip, playerRegistry } = useGameStore();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ '0': true, '1': true });
  const [postTab, setPostTab] = useState<PostMatchTab>('resumo');

  const event = useMemo(() => {
    return [...todaysEvents, ...pastEvents].find(e => e.id === matchId);
  }, [matchId, todaysEvents, pastEvents]);

  if (!event) {
    return (
      <div className="animate-fade-up" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
        <h2>Evento não encontrado</h2>
        <button className="btn btn-outline" onClick={() => navigate('/')} style={{ marginTop: 16 }}>Voltar</button>
      </div>
    );
  }

  const isDone = event.status === 'finished';
  const isLive = event.status === 'live';

  const sections = useMemo(() => {
    const result: { label: string; emoji: string; markets: Market[] }[] = [];
    CATEGORY_GROUPS.forEach(group => {
      const grouped = event.markets.filter(m => group.categories.includes(m.category));
      if (grouped.length > 0) {
        result.push({ label: group.label, emoji: group.emoji, markets: grouped });
      }
    });
    return result;
  }, [event.markets]);

  const toggleSection = (i: number) => {
    setOpenSections(prev => ({ ...prev, [i]: !prev[i] }));
  };

  const getPlayerHistory = (playerId?: string): PlayerGameLog[] => {
    if (!playerId) return [];
    const player = playerRegistry[playerId];
    return player ? player.gameLogs.slice(-5) : [];
  };

  const checkHistoryHit = (cat: string, log: PlayerGameLog, line: number): boolean => {
    if (cat === 'player_goals') return log.goals > 0;
    if (cat === 'player_shots') return log.shotsOnTarget >= line;
    if (cat === 'player_fouls') return log.foulsCommitted >= line;
    if (cat === 'player_cards') return log.yellowCards > 0 || log.redCards > 0;
    if (cat === 'player_assists') return log.assists > 0;
    if (cat === 'player_points') return (log.points || 0) >= line;
    if (cat === 'aces') return (log.aces || 0) >= line;
    return false;
  };

  const isInSlip = (outcomeId: string) => betSlip.some(s => s.outcomeId === outcomeId);

  // ══════════════════════════════════════
  // POST-MATCH ANALYSIS GENERATION
  // ══════════════════════════════════════
  const generateAnalysis = (event: MatchEvent) => {
    if (!event.result) return [];
    const r = event.result;
    const analysis: { title: string; text: string; type: 'info' | 'success' | 'warning' }[] = [];

    if (event.sport === 'Football') {
      // Possession / Dominance
      const homeShots = Object.entries(r.playerStats).filter(([id]) => event.homeTeam.players.some(p => p.id === id)).reduce((s, [, ps]) => s + ps.shots, 0);
      const awayShots = Object.entries(r.playerStats).filter(([id]) => event.awayTeam.players.some(p => p.id === id)).reduce((s, [, ps]) => s + ps.shots, 0);
      const totalShots = homeShots + awayShots || 1;
      const homePoss = Math.round((homeShots / totalShots) * 55 + 20);

      analysis.push({
        title: 'Posse de Bola Estimada',
        text: `${event.homeTeam.name} teve ~${homePoss}% de posse vs ${100 - homePoss}% do ${event.awayTeam.name}. ${homePoss > 55 ? 'O time da casa dominou a posse, ditando o ritmo do jogo.' : homePoss < 45 ? 'O visitante controlou a bola na maior parte do tempo.' : 'Posse equilibrada, com ambas as equipes disputando o meio de campo.'}`,
        type: 'info',
      });

      // Goals Analysis
      if (r.homeScore + r.awayScore === 0) {
        analysis.push({ title: 'Jogo sem Gols', text: 'Partida truncada, com as defesas prevalecendo sobre os ataques. Poucas chances claras para ambos os lados.', type: 'warning' });
      } else if (r.homeScore + r.awayScore >= 4) {
        analysis.push({ title: 'Jogo com Muitos Gols', text: `${r.homeScore + r.awayScore} gols! Partida aberta, com ambas as equipes priorizando o ataque. As defesas tiveram dificuldades para conter os avanços adversários.`, type: 'success' });
      }

      // First Half vs Second Half
      const h1 = r.firstHalf.homeGoals + r.firstHalf.awayGoals;
      const h2 = r.secondHalf.homeGoals + r.secondHalf.awayGoals;
      analysis.push({
        title: 'Análise por Tempo',
        text: `1º Tempo: ${r.firstHalf.homeGoals}–${r.firstHalf.awayGoals} (${h1} gol${h1 !== 1 ? 's' : ''}). 2º Tempo: ${r.secondHalf.homeGoals}–${r.secondHalf.awayGoals} (${h2} gol${h2 !== 1 ? 's' : ''}). ${h2 > h1 ? 'O segundo tempo foi mais movimentado.' : h1 > h2 ? 'A maioria dos gols saiu no primeiro tempo.' : 'Gols distribuídos uniformemente.'}`,
        type: 'info',
      });

      // Corners
      analysis.push({
        title: 'Escanteios',
        text: `Total: ${r.totalCorners} (${event.homeTeam.name}: ${r.homeCorners}, ${event.awayTeam.name}: ${r.awayCorners}). ${r.homeCorners > r.awayCorners + 3 ? 'Grande vantagem nos escanteios para o mandante, indicando pressão constante.' : r.awayCorners > r.homeCorners + 3 ? 'O visitante forçou mais escanteios.' : 'Número equilibrado de escanteios.'}`,
        type: 'info',
      });

    } else if (event.sport === 'Basketball') {
      const q = r.quarters || [];
      if (q.length >= 8) {
        analysis.push({
          title: 'Parciais por Quarto',
          text: `Q1: ${q[0]}–${q[1]} | Q2: ${q[2]}–${q[3]} | Q3: ${q[4]}–${q[5]} | Q4: ${q[6]}–${q[7]}. ${r.homeScore > r.awayScore ? event.homeTeam.name + ' venceu com consistência nos quartos decisivos.' : event.awayTeam.name + ' mostrou superioridade ofensiva no final do jogo.'}`,
          type: 'info',
        });
      }
      const diff = Math.abs(r.homeScore - r.awayScore);
      analysis.push({
        title: diff > 15 ? 'Vitória Dominante' : diff > 5 ? 'Jogo Disputado' : 'Jogo Ponto a Ponto',
        text: `Diferença final de ${diff} pontos. ${diff > 15 ? 'Uma demonstração de força do vencedor, que não deu chances ao adversário.' : diff > 5 ? 'Placar relativamente equilibrado, com o vencedor abrindo vantagem gradualmente.' : 'Jogo eletrizante, decidido nos segundos finais!'}`,
        type: diff <= 5 ? 'success' : 'info',
      });

    } else if (event.sport === 'Tennis') {
      if (r.sets) {
        const setsText = r.sets.map((s, i) => `Set ${i + 1}: ${s[0]}–${s[1]}`).join(' | ');
        analysis.push({
          title: 'Detalhes dos Sets',
          text: `${setsText}. Total de games: ${r.totalGames}. ${r.sets.length === 3 ? 'Match Point no 3º set — partida muito disputada!' : 'Vitória em sets diretos, mostrando superioridade clara.'}`,
          type: r.sets.length === 3 ? 'success' : 'info',
        });
      }
      // Aces
      const p1 = event.homeTeam.players[0];
      const p2 = event.awayTeam.players[0];
      const p1Stats = r.playerStats[p1?.id || ''];
      const p2Stats = r.playerStats[p2?.id || ''];
      if (p1Stats && p2Stats) {
        analysis.push({
          title: 'Serviço & Aces',
          text: `${p1?.name || 'P1'}: ${p1Stats.aces || 0} aces, ${p1Stats.doubleFaults || 0} duplas faltas. ${p2?.name || 'P2'}: ${p2Stats.aces || 0} aces, ${p2Stats.doubleFaults || 0} duplas faltas. ${(p1Stats.aces || 0) > (p2Stats.aces || 0) ? 'Saque dominante de ' + (p1?.name || 'P1') + '.' : 'Equilíbrio no serviço de ambos.'}`,
          type: 'info',
        });
      }
    }

    // Winner Verdict
    if (r.winner !== 'draw') {
      const winnerName = r.winner === 'home' ? event.homeTeam.name : event.awayTeam.name;
      analysis.push({
        title: 'Veredicto Final',
        text: `${winnerName} venceu por ${r.homeScore}–${r.awayScore}. ${event.sport === 'Football' && r.winner === 'away' ? 'Vitória fora de casa sempre merece destaque pela dificuldade.' : 'Resultado justo pelo que ambas as equipes apresentaram em campo.'}`,
        type: 'success',
      });
    }

    return analysis;
  };

  // ══════════════════════════════════════
  // RENDER: POST-MATCH TABS
  // ══════════════════════════════════════
  const renderPostMatchContent = () => {
    if (!event.result) return null;
    const r = event.result;

    const tabStyle = (tab: PostMatchTab) => ({
      padding: '0.5rem 1rem', borderRadius: 'var(--r-full)', fontSize: '0.75rem', fontWeight: 700 as const,
      cursor: 'pointer' as const, border: 'none',
      background: postTab === tab ? 'var(--primary)' : 'rgba(255,255,255,0.04)',
      color: postTab === tab ? 'white' : 'var(--text-muted)',
      transition: 'all 0.2s ease',
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Sofascore-style Tabs */}
        <div style={{ display: 'flex', gap: 6, padding: '0.25rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-full)', width: 'fit-content' }}>
          <button style={tabStyle('resumo')} onClick={() => setPostTab('resumo')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Activity size={12} /> Resumo</span>
          </button>
          <button style={tabStyle('estatisticas')} onClick={() => setPostTab('estatisticas')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={12} /> Estatísticas</span>
          </button>
          <button style={tabStyle('analise')} onClick={() => setPostTab('analise')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><BarChart2 size={12} /> Análise</span>
          </button>
        </div>

        {/* TAB: Resumo (Timeline) */}
        {postTab === 'resumo' && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>Resumo da Partida</h3>

            {/* Football sub-scores */}
            {event.sport === 'Football' && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginBottom: 16, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>1T: {r.firstHalf.homeGoals}–{r.firstHalf.awayGoals}</span>
                <span>2T: {r.secondHalf.homeGoals}–{r.secondHalf.awayGoals}</span>
                <span>Escanteios: {r.totalCorners}</span>
              </div>
            )}

            {/* Basketball quarters */}
            {event.sport === 'Basketball' && r.quarters && r.quarters.length >= 8 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
                {[0, 1, 2, 3].map(q => (
                  <div key={q} style={{ textAlign: 'center', padding: '0.375rem 0.75rem', borderRadius: 'var(--r-sm)', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ fontSize: '0.5625rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Q{q + 1}</div>
                    <div className="mono" style={{ fontWeight: 800, fontSize: '0.8125rem' }}>{r.quarters![q * 2]}–{r.quarters![q * 2 + 1]}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Tennis sets */}
            {event.sport === 'Tennis' && r.sets && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
                {r.sets.map((set, i) => (
                  <div key={i} style={{ textAlign: 'center', padding: '0.375rem 0.75rem', borderRadius: 'var(--r-sm)', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ fontSize: '0.5625rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Set {i + 1}</div>
                    <div className="mono" style={{ fontWeight: 800, fontSize: '0.8125rem' }}>{set[0]}–{set[1]}</div>
                  </div>
                ))}
                <div style={{ textAlign: 'center', padding: '0.375rem 0.75rem', borderRadius: 'var(--r-sm)', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <div style={{ fontSize: '0.5625rem', color: 'var(--primary-light)', fontWeight: 600, textTransform: 'uppercase' }}>Games</div>
                  <div className="mono" style={{ fontWeight: 800, fontSize: '0.8125rem', color: 'var(--primary-light)' }}>{r.totalGames}</div>
                </div>
              </div>
            )}

            {/* Timeline (Football goals, red cards) */}
            {r.timeline && r.timeline.length > 0 && event.sport === 'Football' && (
              <div style={{ marginTop: 8 }}>
                <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Timeline</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {r.timeline.filter(t => t.type === 'goal' || t.type === 'red_card').map((t, idx) => {
                    const p = playerRegistry[t.playerId || ''];
                    const isHome = t.teamId === event.homeTeam.id;
                    return (
                      <div key={idx} style={{ display: 'flex', justifyContent: isHome ? 'flex-start' : 'flex-end', alignItems: 'center', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                        {isHome && <span className="mono" style={{ fontWeight: 800, fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{t.minute}'</span>}
                        {t.type === 'goal' ? '⚽' : '🟥'}
                        <span style={{ fontWeight: 600 }}>{p ? p.name : 'Desconhecido'}</span>
                        {!isHome && <span className="mono" style={{ fontWeight: 800, fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{t.minute}'</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: Estatísticas (Player Stats) */}
        {postTab === 'estatisticas' && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>Estatísticas de Jogadores</h3>
            <div style={{ overflowX: 'auto' }}>
              {event.sport === 'Football' && (
                <table style={{ width: '100%', fontSize: '0.75rem', textAlign: 'left', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.5rem' }}>Jogador</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Gols</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Assist.</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Chutes(G)</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Faltas</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Cartões</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: event.homeTeam.name, players: event.homeTeam.players },
                      { label: event.awayTeam.name, players: event.awayTeam.players },
                    ].map(team => (
                      <React.Fragment key={team.label}>
                        <tr><td colSpan={6} style={{ padding: '0.5rem', fontWeight: 800, fontSize: '0.6875rem', color: 'var(--primary-light)', textTransform: 'uppercase', letterSpacing: '0.05em', borderTop: '1px solid rgba(255,255,255,0.06)' }}>{team.label}</td></tr>
                        {team.players.map((p, i) => {
                          const stats = r.playerStats[p.id];
                          if (!stats) return null;
                          return (
                            <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                              <td style={{ padding: '0.5rem', fontWeight: 600 }}>{p.name} <span style={{ color: 'var(--text-muted)', fontSize: '0.625rem' }}>({p.position})</span></td>
                              <td style={{ padding: '0.5rem', textAlign: 'center', color: stats.goals > 0 ? 'var(--success)' : '', fontWeight: stats.goals > 0 ? 800 : 400 }}>{stats.goals}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center', color: stats.assists > 0 ? 'var(--primary-light)' : '' }}>{stats.assists}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center' }}>{stats.shots}({stats.shotsOnTarget})</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center' }}>{stats.foulsCommitted}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                                {stats.yellowCards > 0 && '🟨'}
                                {stats.redCards > 0 && '🟥'}
                                {stats.yellowCards === 0 && stats.redCards === 0 && '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              )}

              {event.sport === 'Basketball' && (
                <table style={{ width: '100%', fontSize: '0.75rem', textAlign: 'left', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.5rem' }}>Jogador</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>PTS</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>REB</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>AST</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Faltas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: event.homeTeam.name, players: event.homeTeam.players },
                      { label: event.awayTeam.name, players: event.awayTeam.players },
                    ].map(team => (
                      <React.Fragment key={team.label}>
                        <tr><td colSpan={5} style={{ padding: '0.5rem', fontWeight: 800, fontSize: '0.6875rem', color: '#f97316', textTransform: 'uppercase', letterSpacing: '0.05em', borderTop: '1px solid rgba(255,255,255,0.06)' }}>{team.label}</td></tr>
                        {team.players.slice(0, 5).map((p, i) => {
                          const stats = r.playerStats[p.id];
                          if (!stats) return null;
                          return (
                            <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                              <td style={{ padding: '0.5rem', fontWeight: 600 }}>{p.name}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 800, color: (stats.points || 0) >= 20 ? 'var(--warning)' : '' }}>{stats.points || 0}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center' }}>{stats.rebounds || 0}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center' }}>{stats.bballAssists || 0}</td>
                              <td style={{ padding: '0.5rem', textAlign: 'center' }}>{stats.foulsCommitted}</td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              )}

              {event.sport === 'Tennis' && (
                <table style={{ width: '100%', fontSize: '0.75rem', textAlign: 'left', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.5rem' }}>Jogador</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Aces</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Duplas Faltas</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>Sets Vencidos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[event.homeTeam.players[0], event.awayTeam.players[0]].map((p, i) => {
                      if (!p) return null;
                      const stats = r.playerStats[p.id];
                      if (!stats) return null;
                      const isWinner = (i === 0 && r.winner === 'home') || (i === 1 && r.winner === 'away');
                      return (
                        <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                          <td style={{ padding: '0.5rem', fontWeight: 700, color: isWinner ? 'var(--success)' : '' }}>
                            {isWinner && '🏆 '}{p.name}
                          </td>
                          <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 700 }}>{stats.aces || 0}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'center', color: (stats.doubleFaults || 0) > 4 ? 'var(--danger)' : '' }}>{stats.doubleFaults || 0}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 800 }}>{i === 0 ? r.homeScore : r.awayScore}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB: Análise (Sofascore-style) */}
        {postTab === 'analise' && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart2 size={18} style={{ color: 'var(--primary-light)' }} /> Análise do Jogo
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {generateAnalysis(event).map((item, idx) => (
                <div key={idx} style={{
                  padding: '1rem',
                  borderRadius: 'var(--r-md)',
                  background: item.type === 'success' ? 'rgba(16,185,129,0.06)' : item.type === 'warning' ? 'rgba(245,158,11,0.06)' : 'rgba(99,102,241,0.06)',
                  border: `1px solid ${item.type === 'success' ? 'rgba(16,185,129,0.15)' : item.type === 'warning' ? 'rgba(245,158,11,0.15)' : 'rgba(99,102,241,0.15)'}`,
                }}>
                  <div style={{
                    fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4,
                    color: item.type === 'success' ? 'var(--success)' : item.type === 'warning' ? 'var(--warning)' : 'var(--primary-light)',
                  }}>
                    {item.title}
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-up">
      <button className="btn btn-ghost" onClick={() => navigate('/')} style={{ marginBottom: 12, gap: 6 }}>
        <ArrowLeft size={16} /> Voltar
      </button>

      {/* ── Match Header ── */}
      <div className="card" style={{
        padding: '1.5rem 2rem', marginBottom: '1rem', textAlign: 'center',
        borderLeft: isLive ? '4px solid var(--danger)' : isDone ? '4px solid var(--success)' : `4px solid ${SPORT_COLORS[event.sport]}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12, fontSize: '0.75rem' }}>
          <span className="sport-tag" style={{ border: `1px solid ${SPORT_COLORS[event.sport]}40`, background: `${SPORT_COLORS[event.sport]}10`, color: 'white' }}>
            <div className="sport-dot" style={{ background: SPORT_COLORS[event.sport], boxShadow: isLive ? '0 0 8px var(--danger)' : `0 0 8px ${SPORT_COLORS[event.sport]}80` }} />
            {event.sport === 'Football' ? 'Futebol' : event.sport === 'Basketball' ? 'Basquete' : 'Tênis'}
          </span>
          {event.competition && <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600 }}>{event.competition}</span>}
          {isLive && <span className="badge badge-danger" style={{ animation: 'pulse-glow 2s infinite' }}><Radio size={8} /> AO VIVO</span>}
          {isDone && <span className="badge badge-success"><CheckCircle2 size={8} /> Encerrado</span>}
          <span className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{String(event.kickoffHour).padStart(2, '0')}:00</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24 }}>
          <div style={{ flex: 1, textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: '1.25rem' }}>{event.homeTeam.name}</div>
          </div>
          
          {(isDone && event.result) ? (
            <div className="mono" style={{ fontSize: '2.25rem', fontWeight: 900, minWidth: 90, textAlign: 'center' }}>
              {event.result.homeScore} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>—</span> {event.result.awayScore}
            </div>
          ) : (isLive && event.liveResult) ? (
            <div className="mono" style={{ fontSize: '2.25rem', fontWeight: 900, minWidth: 90, textAlign: 'center', color: 'var(--danger)' }}>
              {event.liveResult.homeScore} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>—</span> {event.liveResult.awayScore}
              <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--danger)', animation: 'pulse-glow 2s infinite' }}>
                {event.sport === 'Football' ? `${event.liveResult.minute}'` : 'HT'}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-muted)', minWidth: 50, textAlign: 'center' }}>vs</div>
          )}

          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 800, fontSize: '1.25rem' }}>{event.awayTeam.name}</div>
          </div>
        </div>
      </div>

      {/* ── Market Sections OR Post-Match View ── */}
      {isDone ? (
        renderPostMatchContent()
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {sections.map((section, sIdx) => {
            const isOpen = openSections[sIdx] ?? false;
            return (
              <div key={sIdx} className="card" style={{ overflow: 'hidden', padding: 0 }}>
                <button
                  onClick={() => toggleSection(sIdx)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.75rem 1rem', background: 'transparent', border: 'none', cursor: 'pointer',
                    color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.8125rem',
                    borderBottom: isOpen ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>{section.emoji}</span>
                    {section.label}
                    <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', fontWeight: 500 }}>({section.markets.length})</span>
                  </span>
                  {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {isOpen && (
                  <div style={{ padding: '0.5rem 0.75rem' }}>
                    {section.markets.map(market => {
                      const logs = getPlayerHistory(market.playerId);
                      const lineMatch = market.name.match(/(\d+)\+/);
                      const line = lineMatch ? parseInt(lineMatch[1]) : 1;
                      const hitCount = logs.filter(l => checkHistoryHit(market.category, l, line)).length;
                      return (
                        <div key={market.id} style={{ marginBottom: 8, padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{market.name}</span>
                            {market.playerId && logs.length > 0 && (
                              <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <TrendingUp size={9} />
                                {hitCount}/{logs.length}
                                <span style={{ display: 'flex', gap: 2 }}>
                                  {logs.map((log, i) => {
                                    const hit = checkHistoryHit(market.category, log, line);
                                    return (
                                      <span key={i} style={{
                                        width: 12, height: 12, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '0.4375rem', fontWeight: 800,
                                        background: hit ? 'var(--success-bg)' : 'var(--danger-bg)',
                                        color: hit ? 'var(--success)' : 'var(--danger)',
                                      }}>{hit ? '✓' : '✗'}</span>
                                    );
                                  })}
                                </span>
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${market.outcomes.length}, 1fr)`, gap: 4 }}>
                            {market.outcomes.map(outcome => {
                              const selected = isInSlip(outcome.id);
                              return (
                                <button
                                  key={outcome.id}
                                  onClick={() => {
                                    addToSlip({
                                      eventId: event.id, marketId: market.id, outcomeId: outcome.id,
                                      marketName: market.name, outcomeLabel: outcome.label,
                                      odds: outcome.odds, matchInfo: `${event.homeTeam.name} vs ${event.awayTeam.name}`,
                                    });
                                  }}
                                  className={`odd-btn ${selected ? 'selected' : ''}`}
                                  style={{ padding: '0.4rem 0.5rem' }}
                                >
                                  <span className="odd-label" style={{ fontSize: '0.5625rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                                    {outcome.label}
                                  </span>
                                  <span className="odd-value" style={{ fontSize: '0.8125rem' }}>
                                    {outcome.odds.toFixed(2)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MatchDetail;
