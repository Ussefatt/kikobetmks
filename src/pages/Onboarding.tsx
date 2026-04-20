import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { FOOTBALL_TEAMS_FIXED, BASKETBALL_TEAMS_FIXED } from '../lib/eventGenerator';
import type { SocialProfile } from '../lib/types';
import { ArrowRight, Wallet, Target, Shield, Coins, Shuffle, ChevronRight, Sparkles, TrendingUp, Zap } from 'lucide-react';

const Onboarding: React.FC = () => {
  const setupGame = useGameStore(s => s.setupGame);
  
  const [step, setStep] = useState(0);
  const [bankroll, setBankroll] = useState(100);
  const [profile, setProfile] = useState<SocialProfile>('medium');
  const [goals, setGoals] = useState({ daily: 10, weekly: 50, monthly: 200 });
  const [favoriteTeams, setFavoriteTeams] = useState<string[]>([]);

  const handleStart = () => {
    setupGame(bankroll, profile, { daily: goals.daily, weekly: goals.weekly, monthly: goals.monthly }, false, favoriteTeams);
  };

  const randomizeAll = () => {
    setBankroll(Math.floor(Math.random() * 950 + 50));
    const p: SocialProfile[] = ['low', 'medium', 'high'];
    setProfile(p[Math.floor(Math.random() * 3)]);
    setGoals(prev => ({ ...prev, monthly: Math.floor(Math.random() * 500 + 50) }));
    setFavoriteTeams([FOOTBALL_TEAMS_FIXED[0].id]);
  };

  const profiles = [
    { id: 'low' as SocialProfile, label: 'Renda Baixa', desc: 'Depósitos limitados a R$30/semana', icon: '🛡️', color: '#22c55e' },
    { id: 'medium' as SocialProfile, label: 'Classe Média', desc: 'Depósitos até R$150/semana', icon: '⚡', color: '#6366f1' },
    { id: 'high' as SocialProfile, label: 'Alta Renda', desc: 'Sem limites de depósitos', icon: '💎', color: '#fbbf24' },
  ];

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      padding: '1.5rem',
      position: 'relative',
      overflow: 'hidden',
      background: 'var(--bg-deep)',
    }}>
      {/* Ambient glow orbs */}
      <div className="glow-orb" style={{ width: 500, height: 500, background: 'var(--primary)', top: '-10%', left: '-10%' }} />
      <div className="glow-orb" style={{ width: 400, height: 400, background: 'var(--accent)', bottom: '-5%', right: '-5%', opacity: 0.1 }} />
      <div className="glow-orb" style={{ width: 300, height: 300, background: '#f59e0b', top: '50%', right: '20%', opacity: 0.05 }} />

      <div style={{ 
        maxWidth: 680, 
        width: '100%', 
        position: 'relative', 
        zIndex: 1 
      }} className="animate-fade-up">

        {/* Logo / Hero */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{
            width: 72, height: 72, margin: '0 auto 1.5rem',
            background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))',
            borderRadius: 20,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 40px var(--primary-glow), 0 8px 24px rgba(0,0,0,0.4)',
            position: 'relative',
          }}>
            <TrendingUp size={34} color="white" strokeWidth={2.5} />
            <div style={{
              position: 'absolute', inset: -2,
              borderRadius: 22,
              background: 'linear-gradient(135deg, var(--primary-light), var(--accent))',
              opacity: 0.3,
              filter: 'blur(8px)',
              zIndex: -1,
            }} />
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>
            <span className="text-gradient">FakeBet</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: 460, margin: '0 auto', lineHeight: 1.6 }}>
            Ambiente seguro para simular apostas esportivas. Teste estratégias, treine gerenciamento de banca — sem risco real.
          </p>
        </div>

        {/* Main Card */}
        <div className="card-glass" style={{ padding: '2rem', borderRadius: 'var(--r-xl)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            
            {/* Bankroll */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                <Coins size={16} style={{ color: 'var(--accent)' }} />
                BANCA INICIAL
              </label>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                background: 'var(--bg-main)', borderRadius: 'var(--r-md)',
                padding: '0.75rem 1rem',
                border: '1px solid rgba(255,255,255,0.06)',
              }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 700, fontSize: '1.125rem' }}>R$</span>
                <input 
                  type="number" 
                  value={bankroll}
                  onChange={e => setBankroll(Number(e.target.value))}
                  style={{
                    flex: 1, background: 'transparent', border: 'none', padding: 0,
                    fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)',
                    outline: 'none', boxShadow: 'none',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                  min="10"
                />
                <button 
                  onClick={randomizeAll}
                  className="btn btn-ghost"
                  style={{ padding: '0.5rem', borderRadius: 'var(--r-full)' }}
                  title="Sortear valores"
                >
                  <Shuffle size={18} />
                </button>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', paddingLeft: 4 }}>
                Dinheiro fictício · sem valor real
              </p>
            </div>

            <div className="divider" />

            {/* Profile */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                <Shield size={16} style={{ color: 'var(--primary-light)' }} />
                PERFIL SOCIOECONÔMICO
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                {profiles.map(p => {
                  const active = profile === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setProfile(p.id)}
                      style={{
                        padding: '1rem 0.75rem',
                        borderRadius: 'var(--r-md)',
                        border: `1.5px solid ${active ? p.color : 'rgba(255,255,255,0.06)'}`,
                        background: active ? `${p.color}12` : 'rgba(255,255,255,0.02)',
                        textAlign: 'center',
                        transition: 'all 200ms',
                        cursor: 'pointer',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      {active && (
                        <div style={{
                          position: 'absolute', top: 0, left: 0, right: 0, height: 2,
                          background: `linear-gradient(90deg, transparent, ${p.color}, transparent)`,
                        }} />
                      )}
                      <div style={{ fontSize: '1.5rem', marginBottom: 6 }}>{p.icon}</div>
                      <div style={{ fontWeight: 700, fontSize: '0.8125rem', color: active ? p.color : 'var(--text-primary)', marginBottom: 2 }}>
                        {p.label}
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                        {p.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divider" />

            {/* Goals */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                <Target size={16} style={{ color: 'var(--success)' }} />
                METAS FINANCEIRAS
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                 
                 <div style={{
                   display: 'flex', alignItems: 'center', gap: 12,
                   background: 'var(--bg-main)', borderRadius: 'var(--r-md)',
                   padding: '0.5rem 0.75rem', border: '1px solid rgba(255,255,255,0.06)',
                 }}>
                   <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', width: 100 }}>Diária (R$)</span>
                   <input
                     type="number" value={goals.daily} onChange={e => setGoals({ ...goals, daily: Number(e.target.value) })}
                     style={{ flex: 1, background: 'transparent', border: 'none', padding: 0, fontSize: '1rem', fontWeight: 700, color: 'white', outline: 'none', fontFamily: "'JetBrains Mono', monospace" }}
                   />
                 </div>

                 <div style={{
                   display: 'flex', alignItems: 'center', gap: 12,
                   background: 'var(--bg-main)', borderRadius: 'var(--r-md)',
                   padding: '0.5rem 0.75rem', border: '1px solid rgba(255,255,255,0.06)',
                 }}>
                   <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', width: 100 }}>Semanal (R$)</span>
                   <input
                     type="number" value={goals.weekly} onChange={e => setGoals({ ...goals, weekly: Number(e.target.value) })}
                     style={{ flex: 1, background: 'transparent', border: 'none', padding: 0, fontSize: '1rem', fontWeight: 700, color: 'white', outline: 'none', fontFamily: "'JetBrains Mono', monospace" }}
                   />
                 </div>

                 <div style={{
                   display: 'flex', alignItems: 'center', gap: 12,
                   background: 'var(--bg-main)', borderRadius: 'var(--r-md)',
                   padding: '0.5rem 0.75rem', border: '1px solid rgba(255,255,255,0.06)',
                 }}>
                   <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', width: 100 }}>Season (R$)</span>
                   <input
                     type="number" value={goals.monthly} onChange={e => setGoals({ ...goals, monthly: Number(e.target.value) })}
                     style={{ flex: 1, background: 'transparent', border: 'none', padding: 0, fontSize: '1rem', fontWeight: 700, color: 'white', outline: 'none', fontFamily: "'JetBrains Mono', monospace" }}
                   />
                 </div>

              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', paddingLeft: 4 }}>
                Acompanhe o P/L para bater suas metas.
              </p>
            </div>

            <div className="divider" />

            {/* Favorite Teams */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                <Target size={16} style={{ color: 'var(--accent)' }} />
                TIMES DO CORAÇÃO (FUT & BASQ)
              </label>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 12 }}>Receba notificações exclusivas quando eles forem jogar e acompanhe de perto.</p>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                 {[...FOOTBALL_TEAMS_FIXED, ...BASKETBALL_TEAMS_FIXED].map(team => {
                    const isSelected = favoriteTeams.includes(team.id);
                    return (
                       <button
                         key={team.id}
                         onClick={() => {
                            if (isSelected) setFavoriteTeams(f => f.filter(id => id !== team.id));
                            else if (favoriteTeams.length < 3) setFavoriteTeams(f => [...f, team.id]);
                         }}
                         style={{
                           padding: '0.5rem 0.75rem', borderRadius: 'var(--r-full)', fontSize: '0.75rem', fontWeight: 600,
                           background: isSelected ? 'var(--primary)' : 'rgba(255,255,255,0.03)',
                           color: isSelected ? 'white' : 'var(--text-muted)',
                           border: `1px solid ${isSelected ? 'var(--primary-light)' : 'rgba(255,255,255,0.08)'}`,
                           cursor: favoriteTeams.length >= 3 && !isSelected ? 'not-allowed' : 'pointer',
                           opacity: favoriteTeams.length >= 3 && !isSelected ? 0.5 : 1
                         }}
                       >
                         {team.emoji} {team.name}
                       </button>
                    )
                 })}
              </div>
              <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', mt: 1 }}>Máximo de 3 escolhas.</p>
            </div>
          </div>

          {/* CTA */}
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '2rem' }}>
            <button onClick={randomizeAll} className="btn btn-outline" style={{ flex: 1 }}>
              <Shuffle size={16} />
              Sortear Tudo
            </button>
            <button onClick={handleStart} className="btn btn-primary btn-lg" style={{ flex: 2 }}>
              <Sparkles size={18} />
              Iniciar Simulação
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        {/* Footer note */}
        <p style={{ textAlign: 'center', fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '1.5rem', lineHeight: 1.5 }}>
          Nenhuma aposta real · Eventos são 100% fictícios · Ferramenta educacional
        </p>
      </div>
    </div>
  );
};

export default Onboarding;
