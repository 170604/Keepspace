import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Search, LogOut, User, LayoutDashboard, Building2, ShieldCheck, Box, Inbox } from 'lucide-react';
import { APP_NAME } from '@keepspace/shared';

export function KeepSpaceLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <path
        d="M16 3.5L28 10V22L16 28.5L4 22V10L16 3.5Z"
        stroke="#780000"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M16 16V28.5" stroke="#780000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M4 10L16 16L28 10" stroke="#780000" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

export function Header() {
  const { isAuthenticated, profile, isHost, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  // Dedicated full-viewport layout for administrative suite
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  // Check if current route features the hero background artwork
  const isHeroPage = ['/', '/browse', '/login', '/register', '/forgot-password'].includes(
    location.pathname
  );
  const isTransparent = isHeroPage && !isScrolled;

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        isTransparent
          ? 'bg-transparent border-b border-transparent shadow-none'
          : 'bg-[#FFFDFB]/95 backdrop-blur-md border-b border-rose-100/60 shadow-xs'
      }`}
    >
      <div className="container mx-auto flex h-18 items-center justify-between px-4 sm:px-8">
        {/* Brand Logo & Browse Spaces */}
        <div className="flex items-center gap-7">
          <Link to="/" className="flex items-center gap-2.5 group">
            <KeepSpaceLogo className="h-7 w-7 transition-transform group-hover:scale-105" />
            <span className="font-extrabold text-xl tracking-tight text-[#780000]">
              {APP_NAME}
            </span>
          </Link>

          {/* Browse Spaces Navbar Item */}
          <Link
            to="/browse"
            className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold text-gray-700 hover:text-[#780000] transition-colors py-1 px-2.5 rounded-full hover:bg-rose-50/50"
          >
            <Search className="h-3.5 w-3.5 text-gray-400 group-hover:text-[#780000]" />
            <span>Browse Spaces</span>
          </Link>
        </div>

        {/* Right Navigation */}
        <nav className="flex items-center gap-4">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              {isHost && (
                <>
                  <Link
                    to="/host/bookings"
                    className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#780000] transition-colors"
                  >
                    <Inbox className="h-3.5 w-3.5 text-gray-400" />
                    <span>Booking Requests</span>
                  </Link>
                  <Link
                    to="/host/dashboard"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#780000] bg-rose-50 border border-rose-200/80 px-3.5 py-1.5 rounded-full hover:bg-rose-100/60 transition-colors"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Host Workspace</span>
                    <span className="sm:hidden">Host</span>
                  </Link>
                </>
              )}

              <Link
                to="/bookings"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-black transition-colors"
              >
                <Box className="h-3.5 w-3.5 text-gray-400" />
                <span>My Bookings</span>
              </Link>

              {isHost && (
                <Link
                  to="/dashboard"
                  className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-black transition-colors"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-gray-400" />
                  <span>Dashboard</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#780000] bg-rose-50 border border-rose-200/80 px-3 py-1.5 rounded-full hover:bg-rose-100 transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Admin Ops</span>
                  <span className="sm:hidden">Admin</span>
                </Link>
              )}

              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-800 hover:bg-gray-50 transition-colors shadow-xs"
              >
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#780000] text-white text-[10px] font-bold">
                  {profile?.full_name ? profile.full_name.slice(0, 1).toUpperCase() : <User className="h-3 w-3" />}
                </div>
                <span className="hidden md:inline">{profile?.full_name?.split(' ')[0] || 'Account'}</span>
                {isAdmin && (
                  <span className="rounded bg-rose-100 px-1 py-0.2 text-[9px] font-mono text-[#780000] uppercase font-bold">
                    Admin
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 p-2 text-xs font-medium text-gray-500 hover:bg-rose-50 hover:text-[#780000] hover:border-rose-200 transition-colors"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden lg:inline text-xs">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/host/onboarding"
                className="text-xs font-semibold text-gray-700 hover:text-black transition-colors hidden sm:inline-block px-2 py-1.5"
              >
                List a Space
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 transition-colors shadow-xs"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-full bg-[#780000] hover:bg-[#600000] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
