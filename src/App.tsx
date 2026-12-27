import { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { CategoryProvider } from './context/CategoryContext';
import ErrorBoundary from './components/ErrorBoundary';
import AuthForm from './components/AuthForm';
import Logo from './components/Logo';
import MatchMoment from './components/MatchMoment';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Matches from './pages/Matches';
import MySwipes from './pages/MySwipes';
import Connections from './pages/Connections';
import MyContributions from './pages/MyContributions';
import { isGuest, wifiOnly } from './wifi/room';

const WifiRoom = lazy(() => import('./wifi/WifiRoom'));
const inWifiRoom = () => isGuest || wifiOnly || window.location.hash === '#wifi';

function App() {
  const [wifi, setWifi] = useState(inWifiRoom);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const update = () => setWifi(inWifiRoom());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  if (wifi) {
    return (
      <ErrorBoundary>
        <Suspense fallback={null}>
          <WifiRoom />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Logo className="h-20 w-20 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <ErrorBoundary>
        <AuthForm onAuthSuccess={() => setUser(auth.currentUser)} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <CategoryProvider>
        <Router>
          <div className="flex min-h-dvh flex-col pb-[calc(64px+var(--safe-bottom))] md:pb-0">
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/my-swipes" element={<MySwipes />} />
              <Route path="/contributions" element={<MyContributions />} />
              <Route path="/connections" element={<Connections />} />
              <Route path="/matches" element={<Matches />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <MatchMoment />
          </div>
        </Router>
      </CategoryProvider>
    </ErrorBoundary>
  );
}

export default App;
