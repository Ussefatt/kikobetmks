import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { TrendingUp, BarChart2, Crown, Wallet, Clock, ChevronsRight, Flame, Target, Timer, SkipForward, FastForward, CalendarCheck, Plus, Receipt, Users } from 'lucide-react';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { bankroll, startOfDayBankroll, startOfWeekBankroll, startingBankroll, currentDay, currentHour, advanceHour, advanceToNextKickoff, advanceDay, todaysEvents, activeBets, betHistory, goals, deposit, profile } = useGameStore();
  const [showDeposit, setShowDeposit] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const profitSeason = bankroll - startingBankroll;
  const profitDay = bankroll - startOfDayBankroll;
  const profitWeek = bankroll - startOfWeekBankroll;
  const dayProgress = (currentDay / 90) * 100;
  const wonBets = betHistory.filter(b => b.status === 'won').length;
  const totalBets = betHistory.length;
  const upcomingCount = todaysEvents.filter(e => e.status === 'upcoming').length;
  const liveCount = todaysEvents.filter(e => e.status === 'live').length;

  const navItems = [
    { name: 'Mercados', path: '/', icon: <TrendingUp size={18} /> },
    { name: 'Longo Prazo', path: '/outrights', icon: <Target size={18} /> },
    { name: 'Calendário', path: '/calendar', icon: <CalendarCheck size={18} /> },
    { name: 'Equipes & Elencos', path: '/teams', icon: <Users size={18} /> },
    { name: 'Minhas Apostas', path: '/my-bets', icon: <Receipt size={18} /> },
    { name: 'Estatísticas', path: '/hub', icon: <BarChart2 size={18} /> },
    { name: 'Premium', path: '/premium', icon: <Crown size={18} />, premium: true },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* ══════ TOP BAR ══════ */}
      <header style={{
        background: 'rgba(56, 56, 56, 1)',
        borderBottom: '1px solid rgba(80, 80, 80, 0.4)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 1.25rem', gap: 16, flexWrap: 'wrap' }}>

          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'var(--primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <TrendingUp size={20} color="white" strokeWidth={2.5} />
            </div>
            <div>
              <span style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '-0.02em', color: 'white' }}>
                FakeBet365
              </span>
              <span style={{ fontSize: '0.5625rem', color: 'var(--primary-light)', display: 'block', lineHeight: 1 }}>SIMULADOR PRO</span>
            </div>
          </div>

          {/* Center: Clock + Bankroll */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Clock */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.03)', padding: '4px 12px', borderRadius: 'var(--r-full)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <Timer size={13} style={{ color: 'var(--text-muted)' }} />
              <span className="mono" style={{ fontWeight: 700, fontSize: '0.875rem' }}>
                Dia {currentDay} ({['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][currentDay % 7]}) · {String(currentHour).padStart(2, '0')}:00
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.03)', padding: '4px 12px', borderRadius: 'var(--r-full)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <Wallet size={13} style={{ color: 'white' }} />
              <span className="mono" style={{ fontWeight: 800, fontSize: '0.9rem', color: 'white' }}>{formatMoney(bankroll)}</span>
              <button onClick={() => setShowDeposit(true)} style={{
                width: 22, height: 22, borderRadius: '50%', border: 'none',
                background: 'var(--primary)', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', fontSize: '0.6875rem', fontWeight: 800, padding: 0,
              }} title="Depositar">
                <Plus size={12} />
              </button>
            </div>

            {/* P/L */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', background: 'rgba(0,0,0,0.1)', padding: '2px 8px', borderRadius: 4 }}>
                <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)', fontWeight: 800 }}>LUCRO DO DIA</span>
                <span className="mono" style={{ fontWeight: 800, fontSize: '0.8rem', color: profitDay >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {profitDay >= 0 ? '+' : ''}{formatMoney(profitDay)}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', background: 'rgba(0,0,0,0.1)', padding: '2px 8px', borderRadius: 4 }}>
                <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)', fontWeight: 800 }}>LUCRO TOTAL</span>
                <span className="mono" style={{ fontWeight: 800, fontSize: '0.8rem', color: profitSeason >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {profitSeason >= 0 ? '+' : ''}{formatMoney(profitSeason)}
                </span>
              </div>
            </div>
          </div>

          {/* Time Controls */}
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={advanceHour} className="btn btn-outline" style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem', gap: 4 }}>
              <Clock size={13} /> +1h
            </button>
            <button onClick={advanceToNextKickoff} className="btn btn-outline" style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem', gap: 4 }}>
              <SkipForward size={13} /> Próx. Jogo
            </button>
            <button onClick={advanceDay} className="btn btn-primary" style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem', gap: 4 }}>
              <FastForward size={13} /> Pular Dia
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 2, background: 'rgba(255,255,255,0.03)' }}>
          <div style={{ height: '100%', width: `${dayProgress}%`, background: 'linear-gradient(90deg, var(--primary), var(--accent))', transition: 'width 0.6s' }} />
        </div>
      </header>

      {/* ══════ BODY ══════ */}
      <div className="container" style={{ flex: 1, display: 'flex', gap: '1.5rem', padding: '1.5rem 1.25rem' }}>

        {/* Sidebar */}
        <aside style={{ width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <nav className="card" style={{ padding: '0.5rem' }}>
            {navItems.map(item => {
              const active = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '0.625rem 0.75rem', borderRadius: 'var(--r-md)',
                  color: active ? 'white' : 'var(--text-muted)',
                  background: active ? 'linear-gradient(135deg, var(--primary), var(--primary-dark))' : 'transparent',
                  boxShadow: active ? '0 2px 12px var(--primary-glow)' : 'none',
                  fontWeight: active ? 600 : 500, fontSize: '0.8125rem',
                  textDecoration: 'none',
                }}>
                  {item.icon}
                  <span>{item.name}</span>
                  {item.premium && !active && <span className="badge badge-premium" style={{ marginLeft: 'auto', fontSize: '0.5625rem' }}>VIP</span>}
                </Link>
              );
            })}
          </nav>

          {/* Stats */}
          <div className="card" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Flame size={12} style={{ color: 'var(--warning)' }} /> Resumo
            </div>
            {[
              { label: 'Jogos Hoje', value: todaysEvents.length, color: 'var(--primary-light)' },
              { label: 'Ao Vivo', value: liveCount, color: liveCount > 0 ? 'var(--danger)' : 'var(--text-muted)' },
              { label: 'A Seguir', value: upcomingCount, color: 'var(--warning)' },
              { label: 'Apostas Ativas', value: activeBets.length, color: 'var(--warning)' },
              { label: 'Win Rate', value: totalBets > 0 ? `${((wonBets / totalBets) * 100).toFixed(0)}%` : '—', color: 'var(--success)' },
            ].map(stat => (
              <div key={stat.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.375rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{stat.label}</span>
                <span className="mono" style={{ fontWeight: 700, fontSize: '0.8125rem', color: stat.color }}>{stat.value}</span>
              </div>
            ))}
          </div>

          {/* Goal System */}
          <div className="card flex flex-col gap-3" style={{ padding: '1rem' }}>
             <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Target size={12} style={{ color: 'var(--primary)' }} /> Metas Financeiras
             </div>
             
             {goals.daily && (
                <div>
                   <div className="flex justify-between text-[0.65rem] mb-1 font-bold">
                      <span className="text-gray-400">Lucro Diário</span>
                      <span className={profitDay >= goals.daily ? 'text-emerald-400' : 'text-gray-300'}>{formatMoney(profitDay)} / {formatMoney(goals.daily)}</span>
                   </div>
                   <div className="progress-bar !h-1.5 bg-gray-800">
                      <div className="progress-bar-fill transition-all !bg-amber-400" style={{ width: `${Math.min(100, Math.max(0, (profitDay / goals.daily) * 100))}%` }} />
                   </div>
                </div>
             )}

             {goals.weekly && (
                <div>
                   <div className="flex justify-between text-[0.65rem] mb-1 font-bold">
                      <span className="text-gray-400">Meta Semanal</span>
                      <span className={profitWeek >= goals.weekly ? 'text-emerald-400' : 'text-gray-300'}>{formatMoney(profitWeek)} / {formatMoney(goals.weekly)}</span>
                   </div>
                   <div className="progress-bar !h-1.5 bg-gray-800">
                      <div className="progress-bar-fill transition-all !bg-blue-400" style={{ width: `${Math.min(100, Math.max(0, (profitWeek / goals.weekly) * 100))}%` }} />
                   </div>
                </div>
             )}

             {goals.monthly && (
                <div>
                   <div className="flex justify-between text-[0.65rem] mb-1 font-bold">
                      <span className="text-gray-400">3 Meses (Season)</span>
                      <span className={profitSeason >= goals.monthly ? 'text-emerald-400' : 'text-gray-300'}>{formatMoney(profitSeason)} / {formatMoney(goals.monthly)}</span>
                   </div>
                   <div className="progress-bar !h-1.5 bg-gray-800">
                      <div className="progress-bar-fill transition-all !bg-emerald-400" style={{ width: `${Math.min(100, Math.max(0, (profitSeason / goals.monthly) * 100))}%` }} />
                   </div>
                </div>
             )}
          </div>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, minWidth: 0 }}>
          {children}
        </main>
      </div>

      {/* ══════ DEPOSIT MODAL ══════ */}
      {showDeposit && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }} onClick={() => setShowDeposit(false)}>
          <div className="card" style={{
            width: 400, maxWidth: '90vw', padding: '2rem',
            border: '1px solid rgba(16,185,129,0.15)',
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.5rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: 'var(--r-full)',
                background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Receipt size={20} style={{ color: 'var(--success)' }} />
              </div>
              <div>
                <h3 style={{ fontWeight: 800, fontSize: '1rem', marginBottom: 2 }}>Depositar</h3>
                <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Dinheiro fictício — sem valor real</p>
              </div>
            </div>

            <div style={{
              background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-md)',
              padding: '0.75rem', marginBottom: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)',
              border: '1px solid rgba(255,255,255,0.04)',
            }}>
              <span style={{ fontWeight: 600 }}>Perfil:</span> {profile === 'low' ? 'Renda Baixa (max R$30)' : profile === 'medium' ? 'Classe Média (max R$150)' : 'Alta Renda (sem limite)'}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 4, display: 'block' }}>Valor do Depósito</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 700 }}>R$</span>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={e => setDepositAmount(e.target.value)}
                  placeholder="0,00"
                  min="1"
                  style={{
                    flex: 1, padding: '0.625rem 0.75rem', borderRadius: 'var(--r-md)',
                    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                    color: 'white', fontWeight: 700, fontSize: '1rem',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: '1rem' }}>
              {[10, 25, 50, 100].map(v => (
                <button key={v} onClick={() => setDepositAmount(String(v))} className="btn btn-outline" style={{ flex: 1, padding: '0.375rem', fontSize: '0.75rem' }}>
                  R${v}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowDeposit(false)} className="btn btn-outline" style={{ flex: 1 }}>
                Cancelar
              </button>
              <button
                onClick={() => {
                  const amount = parseFloat(depositAmount);
                  if (amount > 0) {
                    deposit(amount);
                    setDepositAmount('');
                    setShowDeposit(false);
                  }
                }}
                className="btn btn-primary" style={{ flex: 1, background: 'var(--success)' }}
              >
                <Plus size={14} /> Depositar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
