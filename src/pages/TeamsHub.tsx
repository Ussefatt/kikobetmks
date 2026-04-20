import React, { useMemo, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import type { Team, Player } from '../lib/types';
import { Users, Shield, Target, Trophy, Activity, Filter } from 'lucide-react';

const TeamsHub: React.FC = () => {
  const { todaysEvents, pastEvents, playerRegistry } = useGameStore();
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [sportFilter, setSportFilter] = useState<string>('all');

  // Extract unique teams and their rosters from events
  const teams = useMemo(() => {
    const teamMap: Record<string, Team & { sport: string; competition?: string }> = {};
    const allEvents = [...pastEvents, ...todaysEvents];
    
    allEvents.forEach(event => {
      if (!teamMap[event.homeTeam.id]) teamMap[event.homeTeam.id] = { ...event.homeTeam, sport: event.sport, competition: event.competition };
      if (!teamMap[event.awayTeam.id]) teamMap[event.awayTeam.id] = { ...event.awayTeam, sport: event.sport, competition: event.competition };
    });
    
    let result = Object.values(teamMap).sort((a, b) => b.strength - a.strength);
    if (sportFilter !== 'all') {
      result = result.filter(t => t.sport === sportFilter);
    }
    return result;
  }, [todaysEvents, pastEvents, sportFilter]);

  // Set default selected team
  if (!selectedTeamId && teams.length > 0) {
    setSelectedTeamId(teams[0].id);
  }

  const selectedTeam = teams.find(t => t.id === selectedTeamId);

  const getPlayerStats = (player: Player) => {
    const logs = playerRegistry[player.id]?.gameLogs || [];
    const games = logs.length;
    
    let goals = 0, assists = 0, yellowCards = 0, redCards = 0, shots = 0, foulsCommitted = 0;
    let points = 0, rebounds = 0, bballAssists = 0, aces = 0;
    
    logs.forEach(log => {
      goals += log.goals;
      assists += log.assists;
      yellowCards += log.yellowCards;
      redCards += log.redCards;
      shots += log.shots;
      foulsCommitted += log.foulsCommitted;
      points += log.points || 0;
      rebounds += log.rebounds || 0;
      bballAssists += log.bballAssists || 0;
      aces += log.aces || 0;
    });

    return {
      games, goals, assists, yellowCards, redCards, shots, foulsCommitted,
      points, rebounds, bballAssists, aces,
      avgGoals: games ? (goals / games).toFixed(2) : (player.tendency.goalsPer90).toFixed(2),
      avgAssists: games ? (assists / games).toFixed(2) : (player.tendency.assistsPer90).toFixed(2),
      avgShots: games ? (shots / games).toFixed(2) : (player.tendency.shotsPerGame).toFixed(2),
      avgCards: games ? ((yellowCards + redCards) / games).toFixed(2) : (player.tendency.cardChance).toFixed(2),
      avgPoints: games ? (points / games).toFixed(1) : (player.tendency.pointsPerGame || 0).toFixed(1),
    };
  };

  const isBball = selectedTeam?.sport === 'Basketball';
  const isTennis = selectedTeam?.sport === 'Tennis';

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black flex items-center gap-2 mb-1 uppercase tracking-tighter">
            <Users className="w-6 h-6 text-indigo-500" /> Hub de Equipes e Elencos
          </h2>
          <p className="text-sm text-gray-400 font-medium">Analise as estatísticas reais dos jogadores e forme sua estratégia.</p>
        </div>
      </div>

      {/* Sport filter */}
      <div style={{ display: 'flex', gap: 6 }}>
        {['all', 'Football', 'Basketball', 'Tennis'].map(sport => {
          const active = sportFilter === sport;
          const labels: any = { all: 'Todos', Football: '⚽ Futebol', Basketball: '🏀 Basquete', Tennis: '🎾 Tênis' };
          return (
            <button key={sport} onClick={() => { setSportFilter(sport); setSelectedTeamId(null); }} style={{
              padding: '0.375rem 0.75rem', borderRadius: 'var(--r-full)', fontSize: '0.75rem', fontWeight: 600,
              background: active ? 'var(--primary)' : 'rgba(255,255,255,0.04)', color: active ? 'white' : 'var(--text-muted)',
              border: `1px solid ${active ? 'var(--primary)' : 'rgba(255,255,255,0.06)'}`, cursor: 'pointer',
            }}>
              {labels[sport]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Teams List Navbar */}
        <div className="lg:col-span-1 bg-gray-900 rounded-xl border border-gray-800 overflow-hidden shrink-0 flex flex-col">
          <div className="p-4 border-b border-gray-800 bg-gray-800/30">
            <h3 className="font-bold text-gray-300 text-sm uppercase flex items-center gap-2">
              <Trophy className="w-4 h-4 text-emerald-400" /> Times (Força)
            </h3>
          </div>
          <div className="flex flex-col p-2 space-y-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 300px)' }}>
            {teams.map(team => {
              const active = team.id === selectedTeamId;
              return (
                <button
                  key={team.id}
                  onClick={() => setSelectedTeamId(team.id)}
                  className={`flex items-center justify-between p-3 rounded-lg text-left transition-all font-bold text-sm ${active ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-transparent text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}
                >
                  <div style={{ minWidth: 0, overflow: 'hidden' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{team.name}</div>
                    {(team as any).competition && (
                      <div style={{ fontSize: '0.6rem', color: active ? 'rgba(255,255,255,0.7)' : '#6b7280', fontWeight: 500, marginTop: 2 }}>
                        {(team as any).competition}
                      </div>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${active ? 'bg-indigo-500/50' : 'bg-gray-800'}`}>
                    OVR {team.strength}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Roster & Stats */}
        {selectedTeam && (
          <div className="lg:col-span-3 bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-800 bg-gradient-to-r from-gray-800/40 to-transparent flex items-center justify-between">
              <div>
                <h3 className="text-3xl font-black tracking-tight">{selectedTeam.name}</h3>
                <span className="text-sm text-indigo-400 font-bold uppercase tracking-widest block mt-1">
                  Elenco Oficial — {selectedTeam.strength} Overall
                  {(selectedTeam as any).competition && <span style={{ marginLeft: 8, color: '#6b7280', fontWeight: 500 }}>· {(selectedTeam as any).competition}</span>}
                </span>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-800/80 border-b border-gray-700">
                    <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Jogador</th>
                    <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Pos</th>
                    <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Jogos</th>
                    {!isBball && !isTennis && <>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Gols / MD</th>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Assists / MD</th>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Chutes / MD</th>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Cartões</th>
                    </>}
                    {isBball && <>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Pts / MD</th>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Reb</th>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Ast</th>
                    </>}
                    {isTennis && <>
                      <th className="p-4 font-bold text-gray-400 uppercase text-xs tracking-wider">Aces</th>
                    </>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {selectedTeam.players.map(p => {
                    const stats = getPlayerStats(p);
                    const isDef = p.position.includes('CB') || p.position.includes('LB') || p.position.includes('RB');
                    const isAtt = p.position.includes('ST') || p.position.includes('LW') || p.position.includes('RW');
                    return (
                      <tr key={p.id} className="hover:bg-gray-800/50 transition-colors group">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center font-black text-gray-400 text-xs">
                              {p.number || '-'}
                            </span>
                            <span className="font-bold text-gray-200 group-hover:text-indigo-300 transition-colors">{p.name}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-[0.65rem] font-bold uppercase tracking-widest ${
                            p.position === 'GK' ? 'bg-orange-500/20 text-orange-400' :
                            isDef ? 'bg-blue-500/20 text-blue-400' :
                            isAtt ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {p.position}
                          </span>
                        </td>
                        <td className="p-4 text-gray-400 font-semibold">{stats.games}</td>
                        {!isBball && !isTennis && <>
                          <td className="p-4 font-semibold">
                            <span className="text-white">{stats.goals}</span>
                            <span className="text-gray-500 text-xs ml-1">({stats.avgGoals})</span>
                          </td>
                          <td className="p-4 font-semibold">
                            <span className="text-white">{stats.assists}</span>
                            <span className="text-gray-500 text-xs ml-1">({stats.avgAssists})</span>
                          </td>
                          <td className="p-4 font-semibold">
                            <span className="text-white">{stats.shots}</span>
                            <span className="text-gray-500 text-xs ml-1">({stats.avgShots})</span>
                          </td>
                          <td className="p-4 font-semibold">
                            <div className="flex items-center gap-2">
                              {stats.yellowCards > 0 && (
                                <span className="flex items-center text-xs text-yellow-500 gap-1"><Shield className="w-3 h-3 fill-yellow-500"/> {stats.yellowCards}</span>
                              )}
                              {stats.redCards > 0 && (
                                <span className="flex items-center text-xs text-red-500 gap-1"><Shield className="w-3 h-3 fill-red-500"/> {stats.redCards}</span>
                              )}
                              {stats.yellowCards === 0 && stats.redCards === 0 && <span className="text-gray-600">-</span>}
                            </div>
                          </td>
                        </>}
                        {isBball && <>
                          <td className="p-4 font-semibold">
                            <span className="text-white">{stats.points}</span>
                            <span className="text-gray-500 text-xs ml-1">({stats.avgPoints})</span>
                          </td>
                          <td className="p-4 font-semibold text-white">{stats.rebounds}</td>
                          <td className="p-4 font-semibold text-white">{stats.bballAssists}</td>
                        </>}
                        {isTennis && <>
                          <td className="p-4 font-semibold text-white">{stats.aces}</td>
                        </>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default TeamsHub;
