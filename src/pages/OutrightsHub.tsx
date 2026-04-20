import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { Target, Trophy, Clock, CheckCircle2, TrendingUp, XCircle } from 'lucide-react';
import { FOOTBALL_TEAMS_FIXED } from '../lib/eventGenerator';

const OutrightsHub: React.FC = () => {
  const { currentDay, outrightBets, placeOutrightBet, bankroll } = useGameStore();

  const [stake, setStake] = useState<number | ''>(10);
  const [selectedTarget, setSelectedTarget] = useState<string>('fb_vermelho');

  const targets = FOOTBALL_TEAMS_FIXED;
  const currentTeam = targets.find(t => t.id === selectedTarget) || targets[0];

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  // Suggested lines
  const lines = [
    { category: 'wins_in_total' as const, label: 'Vitórias Totais (Temporada)', thresholds: [10, 15, 20, 25, 30] },
    { category: 'points_in_first_half' as const, label: 'Pontos no 1º Turno (19 Jogos)', thresholds: [25, 35, 45, 50] },
    { category: 'points_in_total' as const, label: 'Pontos Totais (38 Jogos)', thresholds: [45, 60, 75, 90] },
  ];

  // Calculate simple odds based on strength
  const getOdds = (category: string, threshold: number, strength: number) => {
    // strength 0-100.
    const maxWins = 38 * (strength / 100);
    const maxPts = 114 * (strength / 100);
    const halfPts = 57 * (strength / 100);

    let expected = 0;
    if (category === 'wins_in_total') expected = maxWins;
    if (category === 'points_in_total') expected = maxPts;
    if (category === 'points_in_first_half') expected = halfPts;

    // Diff
    const diff = threshold - expected;
    // If asking for a lot more than expected, odds are high.
    // If asking for less, odds are low.
    if (diff <= -10) return 1.05;
    if (diff <= -5) return 1.25;
    if (diff <= 0) return 1.85;
    if (diff <= 5) return 3.50;
    if (diff <= 10) return 8.00;
    if (diff <= 15) return 25.00;
    return 100.00;
  };

  const handlePlace = (category: any, threshold: number, odds: number) => {
    if (!stake || stake <= 0 || stake > bankroll) return;
    placeOutrightBet({
      targetId: currentTeam.id,
      targetName: currentTeam.name,
      category,
      threshold,
      odds,
      stake: Number(stake),
    });
  };

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black flex items-center gap-2 mb-1 uppercase tracking-tighter" style={{ color: 'var(--primary-light)' }}>
            <Target className="w-6 h-6" /> Mercados de Longo Prazo
          </h2>
          <p className="text-sm text-gray-400 font-medium">Aposte no desempenho das equipes ao longo de toda a temporada.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Setup Bet */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6" style={{ background: 'var(--bg-main)' }}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold uppercase tracking-wider text-sm flex items-center gap-2">
                Monte sua Previsão
              </h3>
              <span className="text-xs text-warning bg-warning/10 px-3 py-1 rounded-full font-bold">
                Resolvidos Automáticamente no Futuro
              </span>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">1. Selecione a Equipe</label>
              <div className="flex gap-2 flex-wrap">
                {targets.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTarget(t.id)}
                    className="px-4 py-2 font-bold text-sm rounded-md transition-all border"
                    style={{
                      background: selectedTarget === t.id ? 'var(--primary)' : 'rgba(255,255,255,0.03)',
                      color: selectedTarget === t.id ? 'white' : 'var(--text-muted)',
                      borderColor: selectedTarget === t.id ? 'var(--primary)' : 'rgba(255,255,255,0.06)'
                    }}
                  >
                    {t.emoji} {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">2. Defina o Valor da Aposta (Stake)</label>
              <div className="flex items-center gap-2 bg-gray-900 border border-gray-700/50 rounded-lg px-4 py-2 w-48">
                <span className="text-gray-400 font-bold">R$</span>
                <input
                  type="number"
                  value={stake}
                  onChange={e => setStake(e.target.value ? Number(e.target.value) : '')}
                  className="bg-transparent text-white font-mono font-bold w-full outline-none"
                  min="1"
                />
              </div>
            </div>

            <div className="space-y-6">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-0">3. Selecione a Linha Desejada</label>
              {lines.map((line) => (
                <div key={line.category} className="bg-gray-800/30 rounded-xl p-4 border border-gray-800">
                  <h4 className="text-sm font-bold text-indigo-300 mb-3 uppercase tracking-wide">{line.label}</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {line.thresholds.map(thresh => {
                      const odd = getOdds(line.category, thresh, currentTeam.strength);
                      const cantBet = !stake || stake <= 0 || stake > bankroll;
                      return (
                        <div key={thresh} className="flex flex-col">
                          <button
                            onClick={() => handlePlace(line.category, thresh, odd)}
                            disabled={cantBet}
                            className="bg-gray-900 hover:bg-gray-800 transition-colors border border-gray-700 rounded-lg p-2 flex flex-col items-center gap-1 group disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <span className="text-xs text-gray-400 font-bold group-hover:text-gray-200">Alvo: {thresh}+</span>
                            <span className="font-mono text-logo font-black text-lg group-hover:scale-105 transition-transform">{odd.toFixed(2)}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Active Outrights */}
        <div className="lg:col-span-1">
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden flex flex-col h-full">
            <div className="p-4 border-b border-gray-800 bg-gray-800/30">
              <h3 className="font-bold text-gray-300 text-sm uppercase flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" /> Bilhetes Ativos (Longo Prazo)
              </h3>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              {outrightBets.length === 0 ? (
                <p className="text-gray-500 text-xs text-center py-8">Nenhuma aposta futura ativa. Preveja a temporada e monte sua banca de longo prazo.</p>
              ) : (
                outrightBets.slice().reverse().map(bet => {
                  const lineInfo = lines.find(l => l.category === bet.category);
                  const isWon = bet.status === 'won';
                  const isLost = bet.status === 'lost';
                  const isPending = bet.status === 'pending';

                  return (
                    <div key={bet.id} className={`p-4 rounded-lg border flex flex-col gap-2 ${
                        isWon ? 'bg-emerald-500/10 border-emerald-500/30' : 
                        isLost ? 'bg-red-500/10 border-red-500/30' : 
                        'bg-gray-800/50 border-gray-700'
                    }`}>
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold bg-black/40 px-2 py-0.5 rounded text-gray-300">
                          {bet.targetName}
                        </span>
                        {isPending && <span className="text-[0.65rem] font-bold text-warning uppercase flex items-center gap-1"><Clock className="w-3 h-3"/> Aberta</span>}
                        {isWon && <span className="text-[0.65rem] font-bold text-emerald-400 uppercase flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> GREEN</span>}
                        {isLost && <span className="text-[0.65rem] font-bold text-red-400 uppercase flex items-center gap-1"><XCircle className="w-3 h-3"/> RED</span>}
                      </div>

                      <div className="text-sm font-bold text-gray-100">
                        {lineInfo?.label || bet.category}: <span className="text-indigo-400">{bet.threshold}+</span>
                      </div>

                      <div className="flex justify-between items-end mt-2 pt-2 border-t border-white/5">
                        <div className="flex flex-col">
                          <span className="text-[0.6rem] uppercase text-gray-500 font-bold">Aposta / Odd</span>
                          <span className="font-mono text-xs font-bold text-gray-300">{formatMoney(bet.stake)} <span className="text-gray-500 mx-1 border-l border-gray-600"></span> @{bet.odds.toFixed(2)}</span>
                        </div>
                        <div className="flex flex-col text-right">
                          <span className="text-[0.6rem] uppercase text-gray-500 font-bold">Retorno</span>
                          <span className={`font-mono text-sm font-black ${isLost ? 'text-red-400' : 'text-emerald-400'}`}>
                            {isLost ? formatMoney(0) : formatMoney(bet.stake * bet.odds)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default OutrightsHub;
