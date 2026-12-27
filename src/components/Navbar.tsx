import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Heart, Layers, LogOut, LucideIcon, SquarePen, SquareStack, Users, Wifi } from 'lucide-react';
import { logOut, getUserProfile } from '../lib/firestoreHelpers';
import { auth } from '../lib/firebase';
import Avatar from './Avatar';
import Logo from './Logo';

const navLinks: { to: string; icon: LucideIcon; label: string }[] = [
  { to: '/', icon: Layers, label: 'Discover' },
  { to: '/matches', icon: Heart, label: 'Matches' },
  { to: '/connections', icon: Users, label: 'Friends' },
  { to: '/my-swipes', icon: SquareStack, label: 'Swipes' },
  { to: '/contributions', icon: SquarePen, label: 'Mine' },
];

export default function Navbar() {
  const location = useLocation();
  const [displayName, setDisplayName] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const loadUserProfile = async () => {
      if (auth.currentUser) {
        const profile = await getUserProfile(auth.currentUser.uid);
        if (profile) {
          setDisplayName(profile.displayName);
        }
      }
    };

    loadUserProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await logOut();
      window.location.reload();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-xl" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <Logo className="h-8 w-8" />
            <span className="text-[19px] font-bold tracking-[-0.035em]">SwipeMatch</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-medium transition-colors ${
                  location.pathname === to ? 'bg-ink text-white' : 'text-gray-600 hover:text-ink'
                }`}
              >
                <Icon size={17} strokeWidth={2.2} />
                {label}
              </Link>
            ))}
          </nav>

          <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Account menu" aria-expanded={menuOpen} className="block rounded-full">
              <Avatar name={displayName || ' '} className="h-9 w-9 text-[15px]" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0" onClick={() => setMenuOpen(false)} />
                <div className="animate-fadeIn absolute right-0 top-11 w-52 origin-top-right rounded-3xl bg-white p-2 shadow-lift">
                  <p className="truncate px-3 py-2 text-[15px] font-semibold">{displayName}</p>
                  {Capacitor.isNativePlatform() && (
                    <a href="#wifi" className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-[15px] text-gray-700 hover:bg-gray-100">
                      <Wifi size={17} /> Swipe over Wi-Fi
                    </a>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-[15px] text-gray-700 hover:bg-gray-100"
                  >
                    <LogOut size={17} /> Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/5 bg-paper/90 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: 'var(--safe-bottom)' }}
      >
        <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
          {navLinks.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex w-16 flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${active ? 'text-ink' : 'text-gray-400'}`}
              >
                <Icon size={23} strokeWidth={active ? 2.4 : 2} fill={active && to === '/matches' ? 'currentColor' : 'none'} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
