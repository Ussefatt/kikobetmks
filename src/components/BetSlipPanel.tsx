import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { X, Zap, Trash2, ShoppingCart, Star, GripVertical } from 'lucide-react';

const BetSlipPanel: React.FC = () => {
  const { betSlip, removeFromSlip, clearSlip, placeBet, bankroll, oddsBoost, useOddsBoost } = useGameStore();
  const [stake, setStake] = useState<number | ''>('');

  // ── Drag state ──
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    const rect = panelRef.current!.getBoundingClientRect();
    offset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    e.preventDefault();
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - 395, e.clientX - offset.current.x)),
        y: Math.max(0, Math.min(window.innerHeight - 200, e.clientY - offset.current.y)),
      });
    };
    const onUp = () => { dragging.current = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, []);

  if (betSlip.length === 0) return null;

  const totalOdds = betSlip.reduce((acc, s) => acc * s.odds, 1);
  const isMultiple = betSlip.length > 1;
  let bonusPct = 0;
  if (isMultiple) {
    if (betSlip.length >= 5) bonusPct = 10;
    else if (betSlip.length >= 3) bonusPct = 5;
  }
  const bonusMultiplier = 1 + bonusPct / 100;
  const potentialReturn = stake ? Number(stake) * totalOdds * bonusMultiplier : 0;

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const handlePlace = () => {
    if (!stake || Number(stake) <= 0) return;
    placeBet(Number(stake));
    setStake('');
  };

  // Already boosted any selection in this slip?
  const slipHasBoosted = betSlip.some(s => s.originalOdds !== undefined);

  const posStyle: React.CSSProperties = pos
    ? { position: 'fixed', left: pos.x, top: pos.y, bottom: 'auto', right: 'auto' }
    : { position: 'fixed', bottom: 16, right: 16 };

  return (
    <div ref={panelRef} className="card-glass animate-slide-up" style={{
      ...posStyle,
      width: 380, zIndex: 300,
      borderRadius: 'var(--r-xl)',
      boxShadow: '0 12px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08)',
      overflow: 'hidden', maxHeight: '80vh', display: 'flex', flexDirection: 'column',
    }}>
      {/* Header — draggable */}
      <div
        onMouseDown={onMouseDown}
        style={{
          padding: '0.75rem 1rem',
          background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          cursor: 'grab', userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <GripVertical size={14} style={{ opacity: 0.5 }} />
          <ShoppingCart size={16} />
          <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>
            Boletim · {betSlip.length} {betSlip.length === 1 ? 'seleção' : 'seleções'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={clearSlip} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 'var(--r-full)', width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', border: 'none' }}>
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Selections */}
      <div style={{ overflowY: 'auto', flex: 1, padding: '0.75rem' }}>
        {isMultiple && bonusPct > 0 && (
          <div style={{
            padding: '0.5rem 0.75rem', borderRadius: 'var(--r-md)',
            background: 'var(--premium-glow)', marginBottom: '0.75rem',
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: '0.6875rem', fontWeight: 700, color: '#fde68a',
          }}>
            <Star size={12} />
            Bônus de Acumulada: +{bonusPct}% no retorno!
          </div>
        )}

        {/* Boost Banner — only if not already used today */}
        {!oddsBoost.usedToday && !slipHasBoosted && (
          <div style={{
            padding: '0.5rem', borderRadius: 'var(--r-sm)', background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.2)', marginBottom: '0.75rem',
            display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.6875rem', color: 'var(--warning)',
          }}>
            <Zap size={14} /> Você tem 1 Boost de +{oddsBoost.boostPct}% disponível hoje. Use em 1 seleção.
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {betSlip.map(sel => {
            const isBoosted = sel.originalOdds !== undefined;
            return (
              <div key={sel.outcomeId} style={{
                padding: '0.625rem 0.75rem',
                background: isBoosted ? 'rgba(245, 158, 11, 0.05)' : 'var(--bg-main)', borderRadius: 'var(--r-md)',
                border: isBoosted ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid rgba(255,255,255,0.04)',
                display: 'flex', flexDirection: 'column', gap: 8,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {sel.matchInfo}
                    </div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {sel.marketName}: <span style={{ color: 'var(--primary-light)' }}>{sel.outcomeLabel}</span>
                    </div>
                  </div>
                  <button onClick={() => removeFromSlip(sel.outcomeId)} style={{
                    background: 'rgba(239,68,68,0.15)', borderRadius: 'var(--r-full)',
                    width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--danger)', border: 'none', cursor: 'pointer', flexShrink: 0
                  }}>
                    <X size={10} />
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {/* Show boost button only if: not used today, no other selection is boosted, and this one isn't boosted */}
                  {!oddsBoost.usedToday && !slipHasBoosted && !isBoosted ? (
                    <button
                      onClick={() => useOddsBoost(sel.outcomeId, sel.marketId)}
                      style={{
                        background: 'transparent', border: '1px solid var(--warning)', color: 'var(--warning)',
                        padding: '2px 6px', borderRadius: 4, fontSize: '0.625rem', fontWeight: 700,
                        display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer',
                      }}
                    >
                      <Zap size={10} /> BOOST +{oddsBoost.boostPct}%
                    </button>
                  ) : isBoosted ? (
                    <span style={{ fontSize: '0.625rem', color: 'var(--warning)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Zap size={10} /> BOOSTED!
                    </span>
                  ) : (
                    <span />
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {isBoosted && (
                      <span style={{ textDecoration: 'line-through', fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                        {sel.originalOdds?.toFixed(2)}
                      </span>
                    )}
                    <span className="mono" style={{ fontWeight: 800, fontSize: '0.875rem', color: isBoosted ? 'var(--warning)' : 'var(--accent)' }}>
                      {sel.odds.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {/* Total Odds */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {isMultiple ? 'Odd Acumulada' : 'Odd'}
          </span>
          <span className="mono" style={{ fontWeight: 800, fontSize: '1.125rem', color: 'var(--primary-light)' }}>
            {totalOdds.toFixed(2)}
          </span>
        </div>

        {/* Stake Input */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'var(--bg-main)', borderRadius: 'var(--r-md)',
          padding: '0 0.75rem', border: '1px solid rgba(255,255,255,0.06)',
          marginBottom: 8,
        }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 700, fontSize: '0.8125rem' }}>R$</span>
          <input
            type="number"
            value={stake}
            onChange={(e) => setStake(e.target.value ? Number(e.target.value) : '')}
            placeholder="Valor da aposta"
            style={{
              flex: 1, border: 'none', background: 'transparent', padding: '0.625rem 0',
              fontSize: '1rem', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace",
              boxShadow: 'none', outline: 'none',
            }}
          />
        </div>

        {/* Potential Return */}
        {stake && Number(stake) > 0 && (
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0.5rem 0.75rem', background: 'var(--success-bg)',
            borderRadius: 'var(--r-md)', marginBottom: 8,
          }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--success-light)' }}>Retorno Potencial</span>
            <span className="mono" style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--success)' }}>
              {formatMoney(potentialReturn)}
            </span>
          </div>
        )}

        <button
          onClick={handlePlace}
          disabled={!stake || Number(stake) <= 0 || Number(stake) > bankroll}
          className="btn btn-accent btn-lg"
          style={{
            width: '100%',
            opacity: (!stake || Number(stake) <= 0 || Number(stake) > bankroll) ? 0.4 : 1,
            cursor: (!stake || Number(stake) <= 0 || Number(stake) > bankroll) ? 'not-allowed' : 'pointer',
          }}
        >
          {isMultiple ? `Apostar Múltipla (${betSlip.length}x)` : 'Confirmar Aposta'}
        </button>
      </div>
    </div>
  );
};

export default BetSlipPanel;
