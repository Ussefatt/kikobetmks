import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import type { MatchEvent, EventSport, BetSelection } from '../lib/types';
import { Trophy, Clock, ChevronRight, Radio, CheckCircle2, ExternalLink, Heart, Zap, Sparkles, TrendingUp } from 'lucide-react';
import MatchSimulationModal from '../components/MatchSimulationModal';

const SPORT_LABELS: Record<EventSport, string> = { Football: 'Futebol', Basketball: 'Basquete', Tennis: 'Tênis' };
const SPORT_EMOJI: Record<EventSport, string> = { Football: '⚽', Basketball: '🏀', Tennis: '🎾' };
const SPORT_COLORS: Record<EventSport, string> = { Football: '#3b82f6', Basketball: '#f97316', Tennis: '#84cc16' };

const Dashboard: React.FC = () => {
  const { todaysEvents, currentHour, currentDay, favoriteTeams, addToSlip, betSlip } = useGameStore();
  const navigate = useNavigate();
  const [sportFilter, setSportFilter] = useState<EventSport | 'all'>('all');
  const [liveEventId, setLiveEventId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const list = sportFilter === 'all' ? todaysEvents : todaysEvents.filter(e => e.sport === sportFilter);
    return list.sort((a, b) => a.kickoffHour - b.kickoffHour);
  }, [todaysEvents, sportFilter]);

  const upcoming = filtered.filter(e => e.status === 'upcoming');
  const live = filtered.filter(e => e.status === 'live');
  const finished = filtered.filter(e => e.status === 'finished');

  // ─── SUPER ODD DO DIA (boosted market) ───
  const superOdd = useMemo(() => {
    const upcomingEvents = todaysEvents.filter(e => e.status === 'upcoming' && e.sport === 'Football');
    if (upcomingEvents.length === 0) return null;
    // Pick a random event
    const ev = upcomingEvents[currentDay % upcomingEvents.length];
    // Find a simple market to boost
    const matchResult = ev.markets.find(m => m.name === 'Resultado Final' || m.name === 'Vencedor');
    const btts = ev.markets.find(m => m.name === 'Ambas Marcam');
    const playerGoal = ev.markets.find(m => m.category === 'player_goals');

    const options = [matchResult, btts, playerGoal].filter(Boolean);
    if (options.length === 0) return null;
    const market = options[currentDay % options.length]!;
    const outcome = market.outcomes[0]; // Pick first outcome

    // BOOST the odd significantly — multiply by 1.5 to 2.5x
    const boostFactor = 1.5 + (currentDay % 10) / 10;
    const boostedOdds = Math.round(outcome.odds * boostFactor * 100) / 100;

    return {
      eventId: ev.id,
      matchInfo: `${ev.homeTeam.name} vs ${ev.awayTeam.name}`,
      marketId: market.id,
      marketName: market.name,
      outcomeId: outcome.id,
      outcomeLabel: outcome.label,
      originalOdds: outcome.odds,
      boostedOdds,
      kickoffHour: ev.kickoffHour,
    };
  }, [todaysEvents, currentDay]);

  // ─── MÚLTIPLAS SUGERIDAS (Bingos da Casa) ───
  const suggestedCombos = useMemo(() => {
    const upcomingEvents = todaysEvents.filter(e => e.status === 'upcoming' && e.markets.length > 3);
    if (upcomingEvents.length < 2) return [];

    return Array.from({ length: 2 }).map((_, comboIdx) => {
      const shuffled = [...upcomingEvents].sort(() => Math.random() - 0.5);
      const picked = shuffled.slice(0, Math.min(3, shuffled.length));
      let totalOdd = 1;

      const legs = picked.map(ev => {
        const allMarkets = ev.markets.filter(m => m.outcomes.length >= 2);
        const market = allMarkets[(comboIdx + ev.kickoffHour) % allMarkets.length];
        if (!market) return null;
        const outcomeIdx = (comboIdx) % market.outcomes.length;
        const outcome = market.outcomes[outcomeIdx];
        totalOdd *= outcome.odds;
        return {
          eventId: ev.id,
          matchInfo: `${ev.homeTeam.name} vs ${ev.awayTeam.name}`,
          marketId: market.id,
          marketName: market.name,
          outcomeId: outcome.id,
          outcomeLabel: outcome.label,
          odds: outcome.odds,
        };
      }).filter(Boolean) as { eventId: string; matchInfo: string; marketId: string; marketName: string; outcomeId: string; outcomeLabel: string; odds: number; }[];

      return { id: `combo_${comboIdx}`, legs, totalOdd };
    }).filter(c => c.legs.length >= 2);
  }, [todaysEvents]);

  const handleAddCombo = (combo: typeof suggestedCombos[0]) => {
    combo.legs.forEach(leg => {
      const sel: BetSelection = {
        eventId: leg.eventId,
        marketId: leg.marketId,
        outcomeId: leg.outcomeId,
        marketName: leg.marketName,
        outcomeLabel: leg.outcomeLabel,
        odds: leg.odds,
        matchInfo: leg.matchInfo,
      };
      addToSlip(sel);
    });
  };

  const handleSuperOddAdd = () => {
    if (!superOdd) return;
    addToSlip({
      eventId: superOdd.eventId,
      marketId: superOdd.marketId,
      outcomeId: superOdd.outcomeId,
      marketName: superOdd.marketName,
      outcomeLabel: superOdd.outcomeLabel,
      odds: superOdd.boostedOdds,
      originalOdds: superOdd.originalOdds,
      matchInfo: superOdd.matchInfo,
    });
  };

  const renderScore = (event: MatchEvent) => {
    if (event.status === 'live' && event.liveResult) {
      return (
        <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '1.125rem' }}>
          <span style={{ color: event.liveResult.homeScore > event.liveResult.awayScore ? 'var(--success)' : 'var(--text-primary)' }}>
            {event.liveResult.homeScore}
          </span>
          <span style={{ color: 'var(--danger)', fontSize: '0.75rem' }}>—</span>
          <span style={{ color: event.liveResult.awayScore > event.liveResult.homeScore ? 'var(--success)' : 'var(--text-primary)' }}>
            {event.liveResult.awayScore}
          </span>
          <span style={{ fontSize: '0.5625rem', color: 'var(--danger)', fontWeight: 600, animation: 'pulse-glow 2s infinite' }}>
            {event.sport === 'Football' ? `${event.liveResult.minute}'` : event.sport === 'Basketball' ? `HT` : `Set ${event.liveResult.minute}`}
          </span>
        </div>
      );
    }
    if (event.status === 'finished' && event.result) {
      return (
        <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '1.125rem' }}>
          <span style={{ color: event.result.winner === 'home' ? 'var(--success)' : 'var(--text-muted)' }}>{event.result.homeScore}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>
          <span style={{ color: event.result.winner === 'away' ? 'var(--success)' : 'var(--text-muted)' }}>{event.result.awayScore}</span>
        </div>
      );
    }
    return null;
  };

  const renderMatchCard = (event: MatchEvent) => {
    const isLive = event.status === 'live';
    const isDone = event.status === 'finished';

    return (
      <div
        key={event.id}
        className="card card-hover"
        onClick={() => {
          if (isLive) {
            setLiveEventId(event.id);
          } else {
            navigate(`/match/${event.id}`);
          }
        }}
        style={{
          padding: '1rem 1.25rem', cursor: 'pointer',
          borderLeft: isLive ? '3px solid var(--danger)' : isDone ? '3px solid rgba(255,255,255,0.06)' : `3px solid ${SPORT_COLORS[event.sport]}`,
          opacity: isDone ? 0.65 : 1,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div className="sport-tag" style={{ border: `1px solid ${SPORT_COLORS[event.sport]}40`, background: `${SPORT_COLORS[event.sport]}10`, color: 'white' }}>
            <div className="sport-dot" style={{ background: SPORT_COLORS[event.sport], boxShadow: isLive ? '0 0 8px var(--danger)' : `0 0 8px ${SPORT_COLORS[event.sport]}80` }} />
            {SPORT_LABELS[event.sport]}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isLive && <span className="badge badge-danger" style={{ animation: 'pulse-glow 2s infinite' }}><Radio size={8} /> AO VIVO</span>}
            {isDone && <span className="badge badge-success" style={{ fontSize: '0.5625rem' }}><CheckCircle2 size={8} /> FIM</span>}
            {!isLive && !isDone && (
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {String(event.kickoffHour).padStart(2, '0')}:00
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', marginBottom: 3 }}>{event.homeTeam.name}</div>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{event.awayTeam.name}</div>
          </div>

          {/* Live/Final score */}
          {(isLive || isDone) && (
            <div style={{ marginRight: 12 }}>
              {renderScore(event)}
            </div>
          )}

          {/* Quick odds (only for upcoming) */}
          {!isDone && !isLive && (
            <div style={{ display: 'flex', gap: 4 }}>
              {(['home', 'draw', 'away'] as const).map(type => {
                const val = event.odds[type];
                if (!val) return null;
                const label = type === 'home' ? '1' : type === 'draw' ? 'X' : '2';
                return (
                  <div key={type} className="odd-btn" style={{ minWidth: 52, pointerEvents: 'none' }}>
                    <span className="odd-label">{label}</span>
                    <span className="odd-value">{val.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          )}

          {isLive && (
             <div className="bg-indigo-600/10 text-indigo-400 text-xs font-bold px-3 py-1.5 rounded-md flex items-center gap-1 mr-2 border border-indigo-500/20">
                <ExternalLink className="w-3 h-3" /> Assistir
             </div>
          )}

          <ChevronRight size={18} style={{ color: 'var(--text-muted)', marginLeft: 8, flexShrink: 0 }} />
        </div>

        <div style={{ marginTop: 6, fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
          {event.markets.length} mercados
        </div>
      </div>
    );
  };

  const favoriteEventsToday = useMemo(() => {
     return todaysEvents.filter(e => (favoriteTeams || []).some(ft => e.homeTeam.id === ft || e.awayTeam.id === ft));
  }, [todaysEvents, favoriteTeams]);

  const isSuperOddInSlip = superOdd && betSlip.some(s => s.outcomeId === superOdd.outcomeId);

  return (
    <div className="animate-fade-up">

      {favoriteEventsToday.length > 0 && favoriteEventsToday.some(e => e.status !== 'finished') && (
        <div style={{
           marginBottom: '1.5rem', background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, transparent 100%)',
           border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 'var(--r-md)', padding: '1rem',
           display: 'flex', alignItems: 'center', gap: 12
        }}>
           <Heart size={24} style={{ color: '#ef4444' }} className="animate-pulse" />
           <div>
              <h4 style={{ fontWeight: 800, fontSize: '0.875rem', color: '#ef4444', marginBottom: 2 }}>DIA DE JOGO DO TIME DO CORAÇÃO!</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                 Seu time favorito tem compromisso hoje. Não deixe de fazer uma fezinha!
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                 {favoriteEventsToday.map(e => (
                    <span key={e.id} style={{ display: 'inline-block', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: 4, color: 'white', fontSize: '0.75rem', fontWeight: 600 }}>
                       {e.homeTeam.name} vs {e.awayTeam.name}
                       <span style={{ color: e.status === 'live' ? 'var(--danger)' : 'var(--text-muted)', marginLeft: 6 }}>
                          {e.status === 'upcoming' ? `(às ${String(e.kickoffHour).padStart(2, '0')}:00)` : e.status === 'live' ? 'AO VIVO' : '(Fim)'}
                       </span>
                    </span>
                 ))}
              </div>
           </div>
        </div>
      )}

      {/* ═══ SUPER ODDS SECTION ═══ */}
      {(superOdd || suggestedCombos.length > 0) && (
        <div style={{
          marginBottom: '1.5rem', display: 'grid',
          gridTemplateColumns: superOdd && suggestedCombos.length > 0 ? '1fr 1fr' : '1fr',
          gap: 12,
        }}>
          {/* Super Odd do Dia */}
          {superOdd && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(239,68,68,0.06))',
              border: '1px solid rgba(245,158,11,0.2)',
              borderRadius: 'var(--r-xl)', padding: '1.25rem', position: 'relative', overflow: 'hidden',
            }}>
              <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, borderRadius: '50%', background: 'rgba(245,158,11,0.06)', filter: 'blur(20px)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Zap size={16} style={{ color: '#f59e0b' }} />
                <span style={{ fontWeight: 800, fontSize: '0.75rem', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  🔥 Super Odd do Dia
                </span>
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                {superOdd.matchInfo} · {String(superOdd.kickoffHour).padStart(2, '0')}:00
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: 10 }}>
                {superOdd.marketName}: <span style={{ color: '#fbbf24' }}>{superOdd.outcomeLabel}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <span className="mono" style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  {superOdd.originalOdds.toFixed(2)}
                </span>
                <span className="mono" style={{ fontWeight: 900, fontSize: '1.5rem', color: '#fbbf24', textShadow: '0 0 12px rgba(245,158,11,0.3)' }}>
                  {superOdd.boostedOdds.toFixed(2)}
                </span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); handleSuperOddAdd(); }}
                disabled={!!isSuperOddInSlip}
                className="btn"
                style={{
                  width: '100%', padding: '0.5rem', fontSize: '0.75rem', fontWeight: 700,
                  background: isSuperOddInSlip ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: isSuperOddInSlip ? 'var(--text-muted)' : 'black',
                  border: 'none', borderRadius: 'var(--r-md)', cursor: isSuperOddInSlip ? 'not-allowed' : 'pointer',
                }}
              >
                {isSuperOddInSlip ? '✓ No Boletim' : '⚡ Adicionar ao Boletim'}
              </button>
            </div>
          )}

          {/* Sugeridas / Bingos */}
          {suggestedCombos.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {suggestedCombos.slice(0, 2).map(combo => (
                <div key={combo.id} style={{
                  background: 'rgba(99,102,241,0.05)',
                  border: '1px solid rgba(99,102,241,0.15)',
                  borderRadius: 'var(--r-lg)', padding: '1rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={14} style={{ color: 'var(--primary-light)' }} />
                      <span style={{ fontWeight: 800, fontSize: '0.7rem', color: 'var(--primary-light)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Múltipla da Casa
                      </span>
                    </div>
                    <span className="mono" style={{
                      fontWeight: 900, fontSize: '1rem',
                      color: combo.totalOdd >= 5 ? 'var(--danger)' : 'var(--primary-light)',
                    }}>
                      {combo.totalOdd.toFixed(2)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
                    {combo.legs.map((leg, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', padding: '3px 6px', background: 'rgba(255,255,255,0.02)', borderRadius: 4 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.6rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{leg.matchInfo}</div>
                          <div style={{ fontWeight: 600 }}>{leg.outcomeLabel}</div>
                        </div>
                        <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)', marginLeft: 8, fontSize: '0.75rem' }}>{leg.odds.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleAddCombo(combo); }}
                    className="btn btn-outline"
                    style={{ width: '100%', padding: '0.4rem', fontSize: '0.7rem', fontWeight: 700 }}
                  >
                    + Adicionar Todas ao Boletim
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Trophy size={22} style={{ color: 'var(--accent)' }} /> Jogos do Dia
          </h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>Clique num jogo para ver os mercados</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['all', 'Football', 'Basketball', 'Tennis'] as const).map(sport => {
            const active = sportFilter === sport;
            return (
              <button key={sport} onClick={() => setSportFilter(sport)} style={{
                padding: '0.375rem 0.75rem', borderRadius: 'var(--r-full)', fontSize: '0.75rem', fontWeight: 600,
                background: active ? 'var(--primary)' : 'rgba(255,255,255,0.04)',
                color: active ? 'white' : 'var(--text-muted)',
                border: `1px solid ${active ? 'var(--primary)' : 'rgba(255,255,255,0.06)'}`, cursor: 'pointer',
              }}>
                {sport !== 'all' && <span style={{ marginRight: 4 }}>{SPORT_EMOJI[sport]}</span>}
                {sport === 'all' ? 'Todos' : SPORT_LABELS[sport]}
              </button>
            );
          })}
        </div>
      </div>

      {live.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--danger)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Radio size={14} /> Ao Vivo ({live.length})
          </h3>
          <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {live.map(renderMatchCard)}
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={14} /> A Seguir ({upcoming.length})
          </h3>
          <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcoming.map(renderMatchCard)}
          </div>
        </div>
      )}

      {finished.length > 0 && (
        <div>
          <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} /> Encerrados ({finished.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {finished.map(renderMatchCard)}
          </div>
        </div>
      )}

      {liveEventId && (
         <MatchSimulationModal eventId={liveEventId} onClose={() => setLiveEventId(null)} />
      )}
    </div>
  );
};

export default Dashboard;
