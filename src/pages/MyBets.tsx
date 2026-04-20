import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { Clock, CheckCircle2, XCircle, SearchX, Star, TrendingUp } from 'lucide-react';

const MyBets: React.FC = () => {
  const { betHistory, activeBets, todaysEvents, pastEvents } = useGameStore();
  const [sportFilter, setSportFilter] = React.useState<string>('all');

  const getEventSport = (eventId: string) => {
     return [...todaysEvents, ...pastEvents].find(e => e.id === eventId)?.sport || 'Football';
  };

  const allBets = useMemo(() => {
    let result = [...activeBets, ...betHistory].sort((a, b) => b.placedOnDay - a.placedOnDay || b.placedAtHour - a.placedAtHour);
    if (sportFilter !== 'all') {
       result = result.filter(bet => bet.selections.some(s => getEventSport(s.eventId) === sportFilter));
    }
    return result;
  }, [betHistory, activeBets, sportFilter, todaysEvents, pastEvents]);

  const wonCount = betHistory.filter(b => b.status === 'won').length;
  const lostCount = betHistory.filter(b => b.status === 'lost').length;

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  if (allBets.length === 0) {
    return (
      <div className="animate-fade-up" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
        <SearchX size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem', opacity: 0.3 }} />
        <h3 style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>Nenhuma aposta encontrada</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>Você ainda não fez nenhuma aposta. Volte ao Dashboard e explore os mercados!</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          Minhas Apostas
        </h1>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
              Confira o status de seus bilhetes.
            </p>
            {/* Win/Loss summary */}
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 700, color: 'var(--success)', background: 'rgba(16,185,129,0.1)', padding: '2px 10px', borderRadius: 'var(--r-full)' }}>
                <CheckCircle2 size={12} /> {wonCount} GREEN
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 700, color: 'var(--danger)', background: 'rgba(239,68,68,0.1)', padding: '2px 10px', borderRadius: 'var(--r-full)' }}>
                <XCircle size={12} /> {lostCount} RED
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {['all', 'Football', 'Basketball', 'Tennis'].map(sport => {
               const active = sportFilter === sport;
               const labels: any = { all: 'Todos', Football: '⚽ Fut', Basketball: '🏀 Basquete', Tennis: '🎾 Tênis' };
               return (
                 <button key={sport} onClick={() => setSportFilter(sport)} style={{
                   padding: '0.375rem 0.75rem', borderRadius: 'var(--r-full)', fontSize: '0.75rem', fontWeight: 600,
                   background: active ? 'var(--primary)' : 'rgba(255,255,255,0.04)', color: active ? 'white' : 'var(--text-muted)',
                   border: `1px solid ${active ? 'var(--primary)' : 'rgba(255,255,255,0.06)'}`, cursor: 'pointer',
                 }}>
                   {labels[sport]}
                 </button>
               )
            })}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {allBets.map(bet => {
          const isPending = bet.status === 'pending';
          const isWon = bet.status === 'won';
          const isLost = bet.status === 'lost';

          // Count legs that are resolved
          const legsWon = bet.selections.filter(s => s.status === 'won').length;
          const legsLost = bet.selections.filter(s => s.status === 'lost').length;
          const legsPending = bet.selections.filter(s => !s.status || s.status === 'pending').length;
          const totalLegs = bet.selections.length;

          return (
            <div key={bet.id} className="card" style={{
              padding: 0, overflow: 'hidden',
              borderLeft: isPending ? '4px solid var(--warning)' : isWon ? '4px solid var(--success)' : '4px solid var(--danger)',
            }}>
              {/* Bet Header */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                padding: '1rem 1.25rem',
                background: isWon ? 'rgba(16,185,129,0.04)' : isLost ? 'rgba(239,68,68,0.04)' : 'transparent',
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 800 }}>
                      {bet.isMultiple ? `Múltipla de ${totalLegs}` : 'Aposta Simples'}
                    </span>
                    {isPending && <span className="badge badge-warning" style={{ fontSize: '0.625rem' }}><Clock size={10} /> Aberta</span>}
                    {isWon && <span className="badge badge-success" style={{ fontSize: '0.625rem' }}><CheckCircle2 size={10} /> GREEN!</span>}
                    {isLost && <span className="badge badge-danger" style={{ fontSize: '0.625rem' }}><XCircle size={10} /> RED</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                      Dia {bet.placedOnDay} · {String(bet.placedAtHour).padStart(2, '0')}:00
                    </span>
                    {/* Progress counter for multiples */}
                    {bet.isMultiple && (
                      <span style={{
                        fontSize: '0.65rem', fontWeight: 800,
                        padding: '1px 8px', borderRadius: 'var(--r-full)',
                        background: isWon ? 'rgba(16,185,129,0.15)' : isLost ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                        color: isWon ? 'var(--success)' : isLost ? 'var(--danger)' : 'var(--warning)',
                      }}>
                        ✓ {legsWon}/{totalLegs} {legsPending > 0 ? `(${legsPending} pendente${legsPending > 1 ? 's' : ''})` : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
                    {isPending ? 'Retorno Potencial' : 'Retorno'}
                  </div>
                  <div className="mono" style={{ fontSize: '1.125rem', fontWeight: 900, color: isWon ? 'var(--success)' : isLost ? 'var(--danger)' : 'var(--warning)' }}>
                    {isLost ? 'R$ 0,00' : formatMoney(isPending ? bet.stake * bet.totalOdds * (1 + (bet.bonusPct || 0) / 100) : (bet.payout || 0))}
                  </div>
                </div>
              </div>

              {/* Selections List */}
              <div style={{ padding: '0 0.75rem 0.75rem' }}>
                {bet.selections.map((sel, idx) => {
                  const isSelWon = sel.status === 'won';
                  const isSelLost = sel.status === 'lost';
                  const isSelPending = !sel.status || sel.status === 'pending';
                  
                  return (
                    <div key={`${bet.id}-${idx}`} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '0.5rem 0.625rem', fontSize: '0.8125rem',
                      borderRadius: 'var(--r-sm)', marginTop: 4,
                      background: isSelWon ? 'rgba(16,185,129,0.06)' : isSelLost ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.02)',
                      borderLeft: isSelWon ? '3px solid var(--success)' : isSelLost ? '3px solid var(--danger)' : '3px solid rgba(255,255,255,0.08)',
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                          {isSelWon && <CheckCircle2 size={12} style={{ color: 'var(--success)', flexShrink: 0 }} />}
                          {isSelLost && <XCircle size={12} style={{ color: 'var(--danger)', flexShrink: 0 }} />}
                          {isSelPending && <Clock size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
                          <Link to={`/match/${sel.eventId}`} style={{ color: isSelWon ? 'var(--success)' : isSelLost ? 'var(--danger)' : 'var(--text-primary)', textDecoration: 'none', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.opacity = '0.7'} onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                            {sel.matchInfo}
                          </Link>
                        </div>
                        <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <span>
                            {sel.marketName} <span style={{ color: 'var(--primary-light)', paddingLeft: 4 }}>• {sel.outcomeLabel}</span>
                          </span>
                          {isSelLost && sel.missReason && (
                             <span style={{
                               background: 'rgba(239,68,68,0.12)', color: '#f87171',
                               padding: '1px 8px', borderRadius: 4,
                               fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.03em',
                               marginLeft: 'auto',
                             }}>
                               {sel.missReason}
                             </span>
                          )}
                        </div>
                      </div>
                      <div className="mono" style={{ fontWeight: 700, color: sel.originalOdds ? 'var(--warning)' : 'var(--text-primary)', marginLeft: 8, fontSize: '0.8125rem' }}>
                        {sel.odds.toFixed(2)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bet Footer Info */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.625rem 1.25rem', fontSize: '0.75rem',
                background: 'rgba(255,255,255,0.015)', borderTop: '1px solid rgba(255,255,255,0.04)',
              }}>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>Aposta:</span> <span className="mono" style={{ fontWeight: 700 }}>{formatMoney(bet.stake)}</span></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Odd:</span> <span className="mono" style={{ fontWeight: 700 }}>{bet.totalOdds.toFixed(2)}</span></div>
                </div>
                {bet.bonusPct ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#fde68a', fontWeight: 600 }}>
                    <Star size={12} /> Bônus Acumulada: +{bet.bonusPct}%
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyBets;
