import React, { useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import { Target, TrendingDown, TrendingUp, AlertTriangle, BarChart2, Trophy, XCircle, RotateCcw, Brain, Flame, ShieldCheck } from 'lucide-react';

const MonthReview: React.FC = () => {
  const { bankroll, startingBankroll, goals, betHistory, resetApp } = useGameStore();

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const report = useMemo(() => {
    const wonCount = betHistory.filter(b => b.status === 'won').length;
    const lostCount = betHistory.filter(b => b.status === 'lost').length;
    const profit = bankroll - startingBankroll;
    const winRate = betHistory.length > 0 ? (wonCount / betHistory.length) * 100 : 0;
    const totalStaked = betHistory.reduce((s, b) => s + b.stake, 0);
    const totalReturns = betHistory.filter(b => b.status === 'won').reduce((s, b) => s + (b.payout || 0), 0);
    const roi = totalStaked > 0 ? ((totalReturns - totalStaked) / totalStaked) * 100 : 0;
    const avgStake = betHistory.length > 0 ? totalStaked / betHistory.length : 0;
    const biggestWin = betHistory.filter(b => b.status === 'won').reduce((max, b) => Math.max(max, b.payout || 0), 0);
    const biggestLoss = betHistory.filter(b => b.status === 'lost').reduce((max, b) => Math.max(max, b.stake), 0);
    const metGoal = goals.monthly ? profit >= goals.monthly : false;

    let verdictTitle = '';
    let verdictText = '';
    let verdictType: 'success' | 'warning' | 'danger' = 'warning';

    if (bankroll <= 0) {
      verdictTitle = 'Bancarrota Total';
      verdictText = 'Você quebrou a banca. Numa situação real, isso poderia significar perda financeira grave. Este resultado demonstra a importância de limits de perda e gestão de banca disciplinada. Apostar de forma emocional geralmente leva a resultados catastróficos.';
      verdictType = 'danger';
    } else if (profit > 0 && metGoal) {
      verdictTitle = 'Meta Atingida!';
      verdictText = `Parabéns, você bateu sua meta de ${formatMoney(goals.monthly!)}. Porém, lembre-se: na vida real, a casa de apostas sempre tem margem estatística. Manter lucro consistente é extremamente raro. Use essa simulação como aprendizado, não como validação.`;
      verdictType = 'success';
    } else if (profit > 0) {
      verdictTitle = 'Lucro — Mas Sem Meta';
      verdictText = 'Você fechou positivo, embora não tenha atingido a meta mensal. Isso mostra que gerenciamento de banca funciona, mas resultados passados jamais garantem resultados futuros. Tenha cautela.';
      verdictType = 'warning';
    } else {
      verdictTitle = 'Prejuízo de Banca';
      verdictText = 'Sua banca encolheu durante o mês. Analise suas apostas — você apostou em odds muito altas? Aumentou stakes depois de perdas? Ser honesto consigo mesmo sobre padrões de comportamento é o primeiro passo.';
      verdictType = 'danger';
    }

    return { profit, winRate, wonCount, lostCount, roi, avgStake, biggestWin, biggestLoss, metGoal, totalStaked, totalReturns, verdictTitle, verdictText, verdictType };
  }, [bankroll, startingBankroll, goals, betHistory]);

  const verdictColors = {
    success: { bg: 'var(--success-bg)', border: 'rgba(34,197,94,0.2)', icon: 'var(--success)' },
    warning: { bg: 'var(--warning-bg)', border: 'rgba(245,158,11,0.2)', icon: 'var(--warning)' },
    danger: { bg: 'var(--danger-bg)', border: 'rgba(239,68,68,0.2)', icon: 'var(--danger)' },
  };
  const vc = verdictColors[report.verdictType];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-deep)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '2rem',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Glow */}
      <div className="glow-orb" style={{ width: 500, height: 500, background: report.profit > 0 ? 'var(--success)' : 'var(--danger)', top: '-15%', right: '-10%', opacity: 0.08 }} />
      <div className="glow-orb" style={{ width: 300, height: 300, background: 'var(--primary)', bottom: '10%', left: '-5%', opacity: 0.06 }} />

      <div className="animate-fade-up" style={{ maxWidth: 700, width: '100%', position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 64, height: 64, margin: '0 auto 1rem', borderRadius: 'var(--r-full)', background: report.profit > 0 ? 'var(--success-bg)' : 'var(--danger-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${report.profit > 0 ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
            <Brain size={32} style={{ color: report.profit > 0 ? 'var(--success)' : 'var(--danger)' }} />
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 900, marginBottom: 4 }}>
            <span className="text-gradient">Simulação Concluída</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>30 dias · {betHistory.length} apostas · Relatório completo da IA</p>
        </div>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: '1.25rem' }}>
          {[
            { label: 'Banca Final', value: formatMoney(bankroll), color: report.profit >= 0 ? 'var(--success)' : 'var(--danger)', sub: `Início: ${formatMoney(startingBankroll)}` },
            { label: 'Win Rate', value: `${report.winRate.toFixed(1)}%`, color: report.winRate >= 50 ? 'var(--success)' : 'var(--danger)', sub: `${report.wonCount}W / ${report.lostCount}L` },
            { label: 'ROI', value: `${report.roi.toFixed(1)}%`, color: report.roi >= 0 ? 'var(--success)' : 'var(--danger)', sub: `R$ apostados: ${formatMoney(report.totalStaked)}` },
          ].map(stat => (
            <div key={stat.label} className="card" style={{ padding: '1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{stat.label}</div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: 4 }}>{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Secondary Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: '1.25rem' }}>
          <div className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={16} style={{ color: 'var(--success)' }} />
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Maior Ganho</span>
            </div>
            <span className="mono" style={{ fontWeight: 700, color: 'var(--success)' }}>{formatMoney(report.biggestWin)}</span>
          </div>
          <div className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingDown size={16} style={{ color: 'var(--danger)' }} />
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Maior Perda</span>
            </div>
            <span className="mono" style={{ fontWeight: 700, color: 'var(--danger)' }}>{formatMoney(report.biggestLoss)}</span>
          </div>
        </div>

        {/* Result Net */}
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Resultado Líquido</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {report.profit >= 0 ? <TrendingUp size={20} style={{ color: 'var(--success)' }} /> : <TrendingDown size={20} style={{ color: 'var(--danger)' }} />}
              <span className="mono" style={{ fontSize: '1.75rem', fontWeight: 900, color: report.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {report.profit >= 0 ? '+' : ''}{formatMoney(report.profit)}
              </span>
            </div>
          </div>
          {goals.monthly && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Meta</div>
              <div className="mono" style={{ fontWeight: 700, fontSize: '1.125rem', color: report.metGoal ? 'var(--success)' : 'var(--text-primary)' }}>
                {formatMoney(goals.monthly)}
              </div>
              <span className={`badge ${report.metGoal ? 'badge-success' : 'badge-danger'}`} style={{ marginTop: 4 }}>
                {report.metGoal ? <ShieldCheck size={10} /> : <XCircle size={10} />}
                {report.metGoal ? 'Atingida' : 'Não atingida'}
              </span>
            </div>
          )}
        </div>

        {/* AI Verdict */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderRadius: 'var(--r-lg)',
          background: vc.bg,
          border: `1px solid ${vc.border}`,
          marginBottom: '1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '0.75rem' }}>
            <Flame size={20} style={{ color: vc.icon }} />
            <h3 style={{ fontWeight: 800 }}>{report.verdictTitle}</h3>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {report.verdictText}
          </p>
        </div>

        {/* Reset Button */}
        <button onClick={resetApp} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
          <RotateCcw size={18} />
          Recomeçar Simulação
        </button>
      </div>
    </div>
  );
};

export default MonthReview;
