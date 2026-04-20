import React, { useEffect, useState, useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import type { TimelineEvent } from '../lib/types';
import type { MarketCategory } from '../lib/types';
import { FOOTBALL_TEAMS_FIXED } from '../lib/eventGenerator';
import { X, Goal, Target, Square, Play, FastForward, TrendingUp, ChevronUp, ChevronDown, CheckCircle2, XCircle, BrainCircuit } from 'lucide-react';

interface MatchSimulationModalProps {
  eventId: string;
  onClose: () => void;
}

const CATEGORY_GROUPS: { label: string; emoji: string; categories: MarketCategory[] }[] = [
  { label: 'Gols e Resultado', emoji: '⚽', categories: ['match_result', 'goals'] },
  { label: 'Jogador — Gols/Chutes', emoji: '🎯', categories: ['player_goals', 'player_shots'] },
  { label: 'Jogador — Faltas/Cartões', emoji: '🟨', categories: ['player_cards', 'player_fouls'] },
  { label: 'Cartões', emoji: '🟨', categories: ['match_cards', 'manager_cards'] }
];

const MatchSimulationModal: React.FC<MatchSimulationModalProps> = ({ eventId, onClose }) => {
  const { todaysEvents, playerRegistry, betSlip, addToSlip, activeBets } = useGameStore();
  const event = todaysEvents.find(e => e.id === eventId);
  const result = event?.result;

  const [currentMinute, setCurrentMinute] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true); // START PLAYING automatically!
  const [speed, setSpeed] = useState<number>(1.3);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ '0': true, '1': true });

  const aiCommentaries = useMemo(() => [
    "IA: Pressão constante do time da casa. Prevejo chances de gol nos próximos 15 minutos.",
    "IA: Jogo faltoso no meio campo. Tendência alta de cartões em breve.",
    "IA: Ritmo de jogo lento. Tendência Under gols ganhando força.",
    "IA: Ataques laterais perigosos. Mercado de escanteios aquecido.",
    "IA: Jogador principal recebendo muita bola. Fique atento aos chutes a gol!"
  ], []);

  const [aiMessage, setAiMessage] = useState(aiCommentaries[0]);

  useEffect(() => {
    if (currentMinute > 0 && currentMinute % 20 === 0) {
       setAiMessage(aiCommentaries[Math.floor(Math.random() * aiCommentaries.length)]);
    }
  }, [currentMinute, aiCommentaries]);

  useEffect(() => {
    let timer: number;
    if (isPlaying && currentMinute < 90) {
      timer = window.setTimeout(() => {
        setCurrentMinute(m => Math.min(90, m + 1));
      }, speed * 1000);
    } else if (currentMinute >= 90) {
      setIsPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentMinute, speed]);

  if (!event || !result) return null;

  const timeline = result.timeline || [];
  const currentEvents = timeline.filter(t => t.minute <= currentMinute);
  
  const homeGoals = currentEvents.filter(t => t.type === 'goal' && t.teamId === event.homeTeam.id).length;
  const awayGoals = currentEvents.filter(t => t.type === 'goal' && t.teamId === event.awayTeam.id).length;

  const homeTeamVisual = FOOTBALL_TEAMS_FIXED.find(t => t.id === event.homeTeam.id);
  const awayTeamVisual = FOOTBALL_TEAMS_FIXED.find(t => t.id === event.awayTeam.id);

  const renderIcon = (type: TimelineEvent['type']) => {
    switch(type) {
      case 'goal': return <Goal className="w-4 h-4 text-emerald-400" />;
      case 'yellow_card': return <Square className="w-4 h-4 text-yellow-500 fill-yellow-500" />;
      case 'red_card': return <Square className="w-4 h-4 text-red-500 fill-red-500" />;
      case 'shot': return <Target className="w-4 h-4 text-gray-400" />;
      default: return null;
    }
  }

  // Markets Setup
  const sections = useMemo(() => {
    const res: { label: string; emoji: string; markets: any[] }[] = [];
    CATEGORY_GROUPS.forEach(group => {
      const grouped = event.markets.filter(m => group.categories.includes(m.category));
      if (grouped.length > 0) res.push({ label: group.label, emoji: group.emoji, markets: grouped });
    });
    return res;
  }, [event.markets]);
  
  const toggleSection = (i: number | string) => setOpenSections(prev => ({ ...prev, [i]: !prev[i] }));
  const isInSlip = (outcomeId: string) => betSlip.some(s => s.outcomeId === outcomeId);

  // User Bets Logic
  const userBetsInMatch = activeBets.flatMap(bet => bet.selections.filter(sel => sel.eventId === eventId));

  const getBetProgress = (sel: any) => {
    const market = event.markets.find(m => m.id === sel.marketId);
    if (!market) return { current: 0, target: 1, hit: false, failed: false };

    let current = 0;
    let target = 1;
    let hit = false;
    let failed = false;

    if (market.category === 'goals') {
       const totalGoals = homeGoals + awayGoals;
       const lineMatch = market.name.match(/[\d.]+/);
       if (lineMatch) {
          target = Math.ceil(parseFloat(lineMatch[0]));
          current = Math.min(totalGoals, target);
          if (sel.outcomeLabel.startsWith('Mais')) {
             hit = totalGoals >= target;
             failed = currentMinute === 90 && !hit;
          } else {
             // Under
             current = totalGoals;
             target = Math.floor(parseFloat(lineMatch[0]));
             hit = currentMinute === 90 && current <= target;
             failed = current > target;
          }
       }
    } else if (market.category.startsWith('player_')) {
       // Check timeline for that player
       const playerEvents = currentEvents.filter(t => t.playerId === market.playerId);
       
       if (market.category === 'player_goals') {
          current = playerEvents.filter(t => t.type === 'goal').length;
          target = 1; 
          if(sel.outcomeLabel === 'Sim') { hit = current >= target; failed = currentMinute === 90 && !hit; }
          else { hit = currentMinute === 90 && current === 0; failed = current > 0; }
       } else if (market.category === 'player_cards') {
          current = playerEvents.filter(t => t.type === 'yellow_card' || t.type === 'red_card').length;
          target = 1;
          if(sel.outcomeLabel === 'Sim') { hit = current >= target; failed = currentMinute === 90 && !hit; }
          else { hit = currentMinute === 90 && current === 0; failed = current > 0; }
       } else if (market.category === 'player_shots') {
          const lineMatch = market.name.match(/(\d+)\+/);
          target = lineMatch ? parseInt(lineMatch[1]) : 1;
          // Note: for shots we estimate from goals+shots in timeline
          current = playerEvents.filter(t => t.type === 'shot' || t.type === 'goal').length;
          if(sel.outcomeLabel.includes('Mais') || sel.outcomeLabel.includes('+')) { hit = current >= target; failed = currentMinute === 90 && !hit; }
          else { hit = currentMinute === 90 && current < target; failed = current >= target; }
       }
    } else if (market.category === 'match_result') {
       target = 90;
       current = currentMinute;
       if (currentMinute === 90) {
          const isHomeWin = homeGoals > awayGoals;
          const isAwayWin = awayGoals > homeGoals;
          const isDraw = homeGoals === awayGoals;
          
          if(sel.outcomeLabel === event.homeTeam.name) { hit = isHomeWin; failed = !hit; }
          else if(sel.outcomeLabel === event.awayTeam.name) { hit = isAwayWin; failed = !hit; }
          else if(sel.outcomeLabel === 'Empate') { hit = isDraw; failed = !hit; }
          else { hit = true; } // fallback generic
       }
    }

    return { current, target, hit, failed };
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gray-900 border-b border-gray-800">
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X className="w-6 h-6" />
          </button>
          <span className="uppercase text-xs font-bold text-gray-500 tracking-widest flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
             Live HUD
          </span>
        </div>
        
        {/* Controls */}
        <div className="flex items-center gap-3 bg-gray-800 p-1.5 rounded-lg border border-gray-700">
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-2 rounded-md transition-colors ${isPlaying ? 'bg-indigo-500/20 text-indigo-400' : 'hover:bg-gray-700 text-gray-300'}`}
          >
            {isPlaying ? <span className="font-bold text-xs uppercase px-1 focus:outline-none">Pausar</span> : <Play className="w-4 h-4" />}
          </button>
          <div className="w-px h-6 bg-gray-700 mx-1 border" />
          <button onClick={() => setSpeed(1.3)} className={`p-1.5 rounded text-xs font-bold ${speed === 1.3 ? 'bg-gray-700 text-white' : 'text-gray-500'}`}>1x</button>
          <button onClick={() => setSpeed(0.5)} className={`p-1.5 rounded text-xs font-bold ${speed === 0.5 ? 'bg-gray-700 text-white' : 'text-gray-500'}`}>2x</button>
          <button onClick={() => setSpeed(0.1)} className={`p-1.5 rounded text-xs font-bold flex items-center ${speed === 0.1 ? 'bg-indigo-500 text-white' : 'text-gray-500'}`}>
             <FastForward className="w-3 h-3 mr-1" /> Max
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Scoreboard & Pitch display */}
        <div className="flex-[2] flex flex-col border-r border-gray-800 bg-[#0A0E13]">
           <div className="p-8 flex flex-col items-center justify-center border-b border-gray-800 bg-gradient-to-b from-gray-900 to-[#0A0E13]">
              {/* Scorecard */}
              <div className="flex items-center gap-8 justify-center mb-0">
                <div className="text-right flex flex-col items-end">
                  <span className="text-5xl text-gray-100 font-black tracking-tight drop-shadow-lg">{homeTeamVisual?.emoji}</span>
                  <span className="text-sm font-semibold uppercase text-gray-400 mt-3">{event.homeTeam.name}</span>
                </div>
                
                <div className="bg-gray-900/80 px-8 py-5 rounded-2xl border border-gray-700 flex items-center justify-center gap-8 min-w-[240px] relative shadow-2xl backdrop-blur-md">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent opacity-50"></div>
                  <span className="text-6xl font-black text-white">{homeGoals}</span>
                  <div className="flex flex-col items-center">
                    <span className="text-xs text-red-400 font-black mb-1 uppercase tracking-widest bg-red-500/10 px-2 py-0.5 rounded flex items-center gap-1">
                      AO VIVO
                    </span>
                    <span className="text-3xl font-black text-gray-400">{currentMinute}'</span>
                  </div>
                  <span className="text-6xl font-black text-white">{awayGoals}</span>
                </div>

                <div className="text-left flex flex-col items-start">
                   <span className="text-5xl text-gray-100 font-black tracking-tight drop-shadow-lg">{awayTeamVisual?.emoji}</span>
                   <span className="text-sm font-semibold uppercase text-gray-400 mt-3">{event.awayTeam.name}</span>
                </div>
              </div>
           </div>

           {/* Event Log */}
           <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {currentEvents.slice().reverse().map((t, idx) => {
                const player = t.playerId ? playerRegistry[t.playerId] : null;
                const isHome = t.teamId === event.homeTeam.id;
                
                return (
                  <div key={idx} className={`flex items-center gap-4 ${isHome ? 'flex-row' : 'flex-row-reverse'} bg-gray-900/60 p-3 rounded-xl border border-gray-800 animate-slide-up`}>
                     <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center font-black text-gray-400 border border-gray-700 shadow-inner">
                        {t.minute}'
                     </div>
                     <div className={`flex flex-col ${isHome ? 'items-start text-left' : 'items-end text-right'}`}>
                        <div className="flex items-center gap-2">
                           {isHome && renderIcon(t.type)}
                           <span className="text-gray-200 font-black uppercase tracking-wide">
                              {t.type === 'goal' ? 'GOL!' : t.type === 'yellow_card' ? 'Cartão Amarelo' : t.type === 'red_card' ? 'Cartão Vermelho' : 'Finalização'}
                           </span>
                           {!isHome && renderIcon(t.type)}
                        </div>
                        <span className="text-sm text-gray-400 flex items-center gap-1 font-semibold mt-1">
                           {player?.name || 'Desconhecido'} {isHome ? homeTeamVisual?.emoji : awayTeamVisual?.emoji}
                        </span>
                     </div>
                  </div>
                )
              })}
              {currentEvents.length === 0 && (
                <div className="text-center text-gray-600 font-semibold mt-10">Nenhum evento importante ainda.</div>
              )}
           </div>
        </div>

        {/* Right Side: Active Bets & AI Analysis & Live Markets */}
        <div className="flex-1 bg-gray-950 p-5 overflow-y-auto border-l border-gray-800 flex flex-col gap-6">
           
           {/* AI Insight Box */}
           <div className="bg-indigo-900/20 border border-indigo-500/30 p-4 rounded-xl flex items-start gap-4">
             <BrainCircuit className="w-6 h-6 text-indigo-400 shrink-0 mt-1" />
             <div>
                <span className="text-xs font-black uppercase tracking-widest text-indigo-500 block mb-1">IA ANALYTICS — AO VIVO</span>
                <p className="text-sm font-medium text-gray-300 leading-snug">{aiMessage}</p>
             </div>
           </div>

           {/* User Bets Tracking */}
           {userBetsInMatch.length > 0 && (
             <div>
               <h3 className="text-sm font-black text-white uppercase tracking-tight mb-3 flex items-center gap-2">
                 <TrendingUp className="w-4 h-4 text-emerald-400" /> Acompanhamento de Apostas
               </h3>
               <div className="space-y-3">
                 {userBetsInMatch.map((sel, idx) => {
                   const { current, target, hit, failed } = getBetProgress(sel);
                   const isUnder = sel.outcomeLabel.startsWith('Menos');
                   const progressPct = isUnder ? (hit ? 100 : failed ? 100 : (currentMinute/90)*100) : Math.min(100, (current / target) * 100);

                   return (
                     <div key={idx} className="bg-gray-900 p-4 rounded-xl border border-gray-800 relative overflow-hidden">
                       <div className="flex justify-between items-start mb-2 relative z-10">
                         <div>
                           <span className="text-[0.65rem] font-bold text-gray-400 uppercase tracking-widest block">{sel.marketName}</span>
                           <span className="text-sm font-black text-gray-100">{sel.outcomeLabel}</span>
                         </div>
                         <div className="text-right flex flex-col items-end">
                           <span className="text-xs font-bold text-gray-500 bg-gray-800 px-2 py-0.5 rounded">ODD {sel.odds.toFixed(2)}</span>
                           <div className="mt-1">
                             {hit ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : failed ? <XCircle className="w-5 h-5 text-red-500" /> : <span className="text-xs font-bold text-indigo-400">{current}/{target}</span>}
                           </div>
                         </div>
                       </div>
                       {/* Progress Bar under the bet */}
                       {!hit && !failed && (
                         <div className="w-full bg-gray-800 h-1.5 rounded-full mt-3 overflow-hidden relative z-10">
                           <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${progressPct}%` }}></div>
                         </div>
                       )}
                       {hit && <div className="absolute inset-0 bg-emerald-500/10 z-0"></div>}
                       {failed && <div className="absolute inset-0 bg-red-500/10 z-0"></div>}
                     </div>
                   );
                 })}
               </div>
             </div>
           )}

           {/* Live Markets */}
           <div>
             <h3 className="text-sm font-black text-gray-500 uppercase tracking-tight mb-3">Cobertura de Mercados</h3>
             <div className="space-y-3">
               {sections.map((section, sIdx) => {
                 const isOpen = openSections[`m_${sIdx}`] ?? false;
                 return (
                   <div key={sIdx} className="bg-gray-900/50 rounded-xl border border-gray-800 overflow-hidden">
                     <button
                       onClick={() => toggleSection(`m_${sIdx}`)}
                       className="w-full flex items-center justify-between p-3 hover:bg-gray-800 transition-colors"
                     >
                       <span className="text-sm font-bold text-gray-300 flex items-center gap-2">
                         <span>{section.emoji}</span> {section.label}
                       </span>
                       {isOpen ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                     </button>
                     
                     {isOpen && (
                       <div className="p-3 bg-gray-900 space-y-3 border-t border-gray-800">
                         {section.markets.map(market => (
                           <div key={market.id} className="pb-3 border-b border-gray-800 last:border-0 last:pb-0">
                              <span className="text-xs font-semibold text-gray-400 block mb-2">{market.name}</span>
                              <div className="grid grid-cols-2 gap-2">
                                 {market.outcomes.map((outcome: any) => {
                                   const selected = isInSlip(outcome.id);
                                   return (
                                     <button
                                       key={outcome.id}
                                       onClick={() => addToSlip({
                                         eventId: event.id, marketId: market.id, outcomeId: outcome.id,
                                         marketName: market.name, outcomeLabel: outcome.label,
                                         odds: outcome.odds, matchInfo: `${event.homeTeam.name} vs ${event.awayTeam.name}`,
                                       })}
                                       className={`flex items-center justify-between p-2 rounded-lg border text-xs font-bold transition-all ${selected ? 'bg-indigo-600 border-indigo-500 text-white shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-500 hover:bg-gray-700'}`}
                                     >
                                       <span className="truncate mr-2 text-left">{outcome.label}</span>
                                       <span className={selected ? 'text-white' : 'text-indigo-400'}>{outcome.odds.toFixed(2)}</span>
                                     </button>
                                   )
                                 })}
                              </div>
                           </div>
                         ))}
                       </div>
                     )}
                   </div>
                 )
               })}
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default MatchSimulationModal;
