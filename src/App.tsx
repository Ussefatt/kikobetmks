import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useGameStore } from './store/gameStore';
import Dashboard from './pages/Dashboard';
import MatchDetail from './pages/MatchDetail';
import MyBets from './pages/MyBets';
import Onboarding from './pages/Onboarding';
import StatisticsHub from './pages/StatisticsHub';
import PremiumTips from './pages/PremiumTips';
import MonthReview from './pages/MonthReview'; // Season Review later
import OutrightsHub from './pages/OutrightsHub';
import TeamsHub from './pages/TeamsHub';
import Layout from './components/Layout';
import BetSlipPanel from './components/BetSlipPanel';
import MatchSimulationModal from './components/MatchSimulationModal';

function App() {
  const { isSetupComplete, currentDay, autoLiveEventId, clearAutoLiveEvent } = useGameStore();

  if (!isSetupComplete) return <Onboarding />;
  if (currentDay > 90) return <MonthReview />;

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/match/:matchId" element={<MatchDetail />} />
          <Route path="/teams" element={<TeamsHub />} />
          <Route path="/my-bets" element={<MyBets />} />
          <Route path="/hub" element={<StatisticsHub />} />
          <Route path="/outrights" element={<OutrightsHub />} />
          <Route path="/premium" element={<PremiumTips />} />
        </Routes>
      </Layout>
      <BetSlipPanel />
      {autoLiveEventId && (
         <MatchSimulationModal 
           eventId={autoLiveEventId} 
           onClose={clearAutoLiveEvent} 
         />
      )}
    </BrowserRouter>
  );
}

export default App;
