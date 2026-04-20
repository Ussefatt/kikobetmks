import React, { useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import { Crown, Lock, Unlock, Zap, TrendingUp, AlertTriangle, Eye, Sparkles, ShieldCheck, Star, XCircle } from 'lucide-react';

const PremiumTips: React.FC = () => {
  const { premium, joinPremium, cancelPremium, bankroll, todaysEvents, currentDay } = useGameStore();

  const handleSubscribe = () => {
    if (window.confirm('Ao aceitar, 30% da sua banca atual será deduzida imediatamente e a cada 7 dias. Continuar?')) {
      joinPremium(30);
    }
  };

  const handleCancel = () => {
    const daysActive = currentDay - (premium.joinedOnDay || currentDay);
    const penaltyPct = daysActive <= 3 ? 10 : 5;
    if (window.confirm(`Cancelar o plano cobrará uma multa rescisória de ${penaltyPct}% da sua banca atual. Deseja realmente cancelar o Premium?`)) {
      cancelPremium();
    }
  };

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  // Generate premium tips from today's events
  const tips = useMemo(() => {
    if (!premium.isActive) return [];
    return todaysEvents.slice(0, 3).map(event => {
      const isHome = Math.random() > 0.45;
      const confidence = Math.floor(Math.random() * 30 + 60);
      const ev = (Math.random() * 15 + 3).toFixed(1);
      const hStr = event.homeTeam.strength || 80;
      const aStr = event.awayTeam.strength || 80;
      
      let analysisText = '';
      if (isHome) {
        if (hStr > aStr + 10) analysisText = `A equipe da casa possui uma grande vantagem técnica (${hStr} vs ${aStr}). A probabilidade intrínseca do nosso modelo DeepBetting aponta ${confidence}% de chance desta bet bater.`;
        else analysisText = `Confronto muito equilibrado. Nossa IA detectou que as casas precificaram errado o fator casa. Valor esperado (EV) gigante a longo prazo.`;
      } else {
        if (aStr > hStr + 10) analysisText = `O time visitante tem qualidade muito superior e a odd atual desconsidera isso. Encontramos muito valor na odd de ${event.odds.away.toFixed(2)}.`;
        else analysisText = `Linhas de apostas indicam favoritismo caseiro, mas algoritmos preditivos mostram alta probabilidade de surpresa do visitante hoje.`;
      }

      return {
        id: event.id,
        event,
        pick: isHome ? 'home' : 'away',
        pickLabel: isHome ? event.homeTeam.name : event.awayTeam.name,
        confidence,
        ev,
        odd: isHome ? event.odds.home : event.odds.away,
        analysis: analysisText,
      };
    });
  }, [premium.isActive, todaysEvents]);

  // Generate random bingo accas
  const bingos = useMemo(() => {
    if (!premium.isActive || todaysEvents.length < 3) return [];
    const valid = todaysEvents.filter(e => e.status === 'upcoming' && e.markets.length > 0);
    if (valid.length < 2) return [];

    return Array.from({ length: 2 }).map((_, i) => {
       const bEvents = [...valid].sort(() => Math.random() - 0.5).slice(0, 3);
       let oddInfo = 1;
       const legs = bEvents.map(e => {
          const isDraw = e.odds.draw && Math.random() > 0.6;
          const isHome = Math.random() > 0.5;
          const odd = isDraw ? e.odds.draw! : (isHome ? e.odds.home : e.odds.away);
          oddInfo *= odd;
          return { match: `${e.homeTeam.name} vs ${e.awayTeam.name}`, pick: isDraw ? 'Empate' : isHome ? e.homeTeam.name : e.awayTeam.name, odd };
       });
       return { id: `bingo_${i}`, oddInfo, legs };
    });
  }, [premium.isActive, todaysEvents]);

  // ── NOT SUBSCRIBED ──
  if (!premium.isActive) {
    return (
      <div className="animate-fade-up" style={{ maxWidth: 640, margin: '0 auto', paddingTop: '2rem' }}>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--r-xl)', border: '1px solid rgba(251, 191, 36, 0.15)' }}>
          {/* Background glow */}
          <div className="glow-orb" style={{ width: 300, height: 300, background: '#fbbf24', top: '-20%', left: '50%', transform: 'translateX(-50%)', opacity: 0.08 }} />
          <div className="glow-orb" style={{ width: 200, height: 200, background: 'var(--primary)', bottom: '-10%', right: '-5%', opacity: 0.06 }} />

          {/* Content */}
          <div style={{ padding: '3rem 2.5rem', textAlign: 'center', position: 'relative', zIndex: 1 }}>
            <div className="animate-float" style={{ margin: '0 auto 1.5rem', width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 40px var(--premium-glow)' }}>
              <Crown size={40} color="#451a03" />
            </div>

            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
              <span className="text-gradient-gold">Círculo Premium</span>
            </h1>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '2rem', maxWidth: 440, margin: '0 auto 2rem', lineHeight: 1.7 }}>
              Tenha acesso a análises de valor matemático, dicas de apostadores profissionais e sinais gerados por IA sobre os jogos do dia.
            </p>

            {/* Features */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: '2rem', textAlign: 'left' }}>
              {[
                { icon: <Eye size={16} />, text: 'Análise de Value Bets' },
                { icon: <Sparkles size={16} />, text: 'Sinais da IA diários' },
                { icon: <ShieldCheck size={16} />, text: 'Confiança % por tip' },
                { icon: <Star size={16} />, text: 'EV+ calculado em tempo real' },
              ].map((feat, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0.75rem', borderRadius: 'var(--r-md)', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ color: '#fbbf24' }}>{feat.icon}</span>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>{feat.text}</span>
                </div>
              ))}
            </div>

            {/* Cost */}
            <div style={{ background: 'rgba(251,191,36,0.08)', borderRadius: 'var(--r-lg)', padding: '1.25rem', marginBottom: '1.5rem', border: '1px solid rgba(251,191,36,0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#fde68a', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Custo semanal</div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fbbf24' }}>
                30% da banca — {formatMoney(bankroll * 0.3)}
              </div>
              <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: 6 }}>Deduzido automaticamente a cada 7 dias simulados</p>
            </div>

            <button onClick={handleSubscribe} className="btn btn-premium btn-lg" style={{ width: '100%' }}>
              <Unlock size={18} />
              Entrar no Grupo VIP
            </button>

            <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '1rem', lineHeight: 1.5 }}>
              <AlertTriangle size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
              Isso é uma simulação educacional. Dicas premium simuladas não garantem nada na vida real.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── SUBSCRIBED VIEW ──
  return (
    <div className="animate-fade-up">
      {/* Header banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(251,191,36,0.08), rgba(245,158,11,0.04))',
        border: '1px solid rgba(251,191,36,0.12)',
        borderRadius: 'var(--r-xl)',
        padding: '1.25rem 1.5rem',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '1.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 'var(--r-full)', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Crown size={20} color="#451a03" />
          </div>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>
              <span className="text-gradient-gold">Premium Ativo</span>
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sinais atualizados diariamente</p>
          </div>
        </div>
        <span className="badge badge-premium" style={{ fontSize: '0.6875rem' }}>
          <Zap size={10} /> ATIVA — 30%/sem
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
         {/* TIPS */}
         <div>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, fontSize: '1rem', fontWeight: 800 }}>
               <ShieldCheck style={{ color: 'var(--success)' }} /> Sinais de Alta Confiança
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }} className="stagger">
              {tips.map(tip => (
                <div key={tip.id} className="card" style={{ padding: 0, overflow: 'hidden', border: '1px solid rgba(251,191,36,0.08)' }}>
            {/* Confidence bar */}
            <div style={{ height: 3, background: 'rgba(255,255,255,0.03)' }}>
              <div style={{
                height: '100%', width: `${tip.confidence}%`,
                background: tip.confidence > 75 ? 'var(--success)' : tip.confidence > 60 ? 'var(--warning)' : 'var(--danger)',
                borderRadius: 'var(--r-full)',
              }} />
            </div>

            <div style={{ padding: '1rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span className="badge badge-premium">
                  <Sparkles size={10} /> EV+ {tip.ev}%
                </span>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Confiança: <span style={{ fontWeight: 700, color: tip.confidence > 75 ? 'var(--success)' : 'var(--warning)' }}>{tip.confidence}%</span>
                </span>
              </div>

              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  {tip.event.homeTeam.name} vs {tip.event.awayTeam.name}
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                  Apostar em: <span style={{ color: '#fbbf24' }}>{tip.pickLabel}</span>
                </div>
              </div>

              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                background: 'var(--bg-main)', borderRadius: 'var(--r-md)',
                padding: '0.625rem 0.875rem',
                border: '1px solid rgba(255,255,255,0.04)',
                marginBottom: '0.75rem',
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Odd oferecida</span>
                <span className="mono" style={{ fontWeight: 800, fontSize: '1.125rem', color: 'var(--primary-light)' }}>{tip.odd.toFixed(2)}</span>
              </div>

              <div style={{ background: 'rgba(251,191,36,0.05)', padding: '0.75rem', borderRadius: 'var(--r-sm)', border: '1px dashed rgba(251,191,36,0.15)' }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#fbbf24', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Análise DeepBetting™</div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                  {tip.analysis}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
      </div>

      {/* BINGOS */}
      {bingos.length > 0 && (
         <div style={{ marginTop: 24 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, fontSize: '1rem', fontWeight: 800 }}>
               <Sparkles style={{ color: 'var(--warning)' }} /> Bingos da IA (Odds Malucas)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
               {bingos.map(bingo => (
                  <div key={bingo.id} className="card" style={{ border: '1px solid rgba(239,68,68,0.2)', background: 'linear-gradient(180deg, rgba(239,68,68,0.05), transparent)' }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span className="badge badge-danger">ODD {bingo.oddInfo.toFixed(2)}</span>
                        <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Múltipla Pronta</span>
                     </div>
                     <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {bingo.legs.map((leg, idx) => (
                           <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', padding: '0.5rem', borderRadius: 4, display: 'flex', justifyContent: 'space-between' }}>
                              <div>
                                 <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{leg.match}</div>
                                 <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{leg.pick}</div>
                              </div>
                              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary-light)' }}>{leg.odd.toFixed(2)}</div>
                           </div>
                        ))}
                     </div>
                  </div>
               ))}
            </div>
         </div>
      )}

      {/* CANCELAMENTO */}
      <div style={{ marginTop: 32, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'right' }}>
         <button onClick={handleCancel} className="btn" style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.3)', color: 'var(--danger)', fontSize: '0.75rem' }}>
            <XCircle size={14} /> Cancelar Assinatura Premium
         </button>
      </div>

    </div>
  </div>
  );
};

export default PremiumTips;
