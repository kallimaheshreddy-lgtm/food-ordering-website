import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from '@clerk/react';
import {
  Flame,
  Heart,
  LogOut,
  Menu,
  Package,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { isClerkEnabled } from '../config/clerk';

function ClerkDesktopControls() {
  return (
    <div className="hidden items-center gap-2 md:flex">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className="btn-outline px-4 py-2 text-xs">
            Sign In
          </button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button type="button" className="btn-primary px-4 py-2 text-xs">
            Sign Up
          </button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <Link
          to="/orders"
          className="rounded-full border border-neutral-200 px-3 py-2 text-xs font-semibold text-obsidian-800 transition-colors hover:border-brand-500 hover:text-brand-600"
        >
          Orders
        </Link>
        <Link
          to="/profile"
          className="rounded-full border border-neutral-200 px-3 py-2 text-xs font-semibold text-obsidian-800 transition-colors hover:border-brand-500 hover:text-brand-600"
        >
          Profile
        </Link>
        <UserButton
          appearance={{
            elements: { avatarBox: 'h-9 w-9 ring-2 ring-brand-100' },
          }}
        />
      </Show>
    </div>
  );
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/menu?search=${encodeURIComponent(q)}` : '/menu');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-brand-600' : 'text-obsidian-800 hover:text-brand-600'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-100 bg-white/95 backdrop-blur-md">
      {/* Subtle Top Announcement Bar */}
      <div className="bg-obsidian-950 px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-neutral-200">
        Free doorstep delivery on orders above <span className="font-bold text-brand-400">₹499</span>{' '}
        • Use code <span className="rounded bg-brand-600 px-1.5 py-0.5 font-bold text-white">WELCOME50</span> for 50% off
      </div>

      <div className="section-container flex h-[72px] items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-obsidian-950 text-brand-500 shadow-sm">
            <Flame className="h-5 w-5 fill-brand-500" />
          </span>
          <div className="leading-none">
            <span className="font-display text-xl font-extrabold tracking-tight text-obsidian-950">
              FOODIE<span className="text-brand-600"> HUB</span>
            </span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.22em] text-neutral-500">
              Crafted Kitchen
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/menu" className={navLinkClass}>
            Menu
          </NavLink>
          <NavLink to="/track-order" className={navLinkClass}>
            Track Order
          </NavLink>
          <a href="/#offers" className="text-sm font-semibold text-obsidian-800 transition-colors hover:text-brand-600">
            Offers
          </a>
          <a href="/#about" className="text-sm font-semibold text-obsidian-800 transition-colors hover:text-brand-600">
            About
          </a>
        </nav>

        {/* Desktop Search */}
        <form onSubmit={handleSearch} className="hidden max-w-xs flex-1 xl:flex">
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search biryani, pizza, dosa..."
              className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-xs text-obsidian-900 placeholder:text-neutral-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </div>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/wishlist"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-obsidian-800 transition-colors hover:border-brand-600 hover:text-brand-600"
            aria-label="Wishlist"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-obsidian-950 px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            className="relative flex h-10 items-center gap-2 rounded-full bg-obsidian-950 px-3.5 text-sm font-semibold text-white transition-all hover:bg-brand-600 sm:px-4"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">
              {itemCount}
            </span>
          </Link>

          {/* Auth Controls (Clerk when configured, local fallback otherwise) */}
          {isClerkEnabled ? (
            <ClerkDesktopControls />
          ) : isAuthenticated ? (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex h-10 items-center gap-2 rounded-full border border-neutral-200 px-3.5 text-sm font-semibold text-obsidian-900 transition-colors hover:border-brand-500"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {user?.full_name?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="max-w-[96px] truncate">{user?.full_name?.split(' ')[0]}</span>
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-neutral-100 bg-white p-1.5 shadow-elevated">
                    <div className="border-b border-neutral-100 px-3 py-2.5">
                      <p className="truncate text-sm font-bold text-obsidian-950">{user?.full_name}</p>
                      <p className="truncate text-xs text-neutral-500">{user?.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-obsidian-800 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <User className="h-4 w-4" /> My Profile
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-obsidian-800 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Package className="h-4 w-4" /> My Orders
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-obsidian-800 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Heart className="h-4 w-4" /> Wishlist
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn-outline px-4 py-2 text-xs">
                Sign In
              </Link>
            </div>
          )}

          {/* Mobile Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-obsidian-900 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-neutral-100 bg-white px-4 pb-6 pt-4 shadow-lg lg:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search dishes..."
                className="input-field rounded-full py-2.5 pl-10"
              />
            </div>
          </form>

          <div className="flex flex-col gap-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/menu', label: 'Full Menu' },
              { to: '/track-order', label: 'Track Order' },
              { to: '/orders', label: 'My Orders' },
              { to: '/wishlist', label: 'Wishlist' },
              { to: '/profile', label: 'Account & Addresses' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-obsidian-900 hover:bg-brand-50 hover:text-brand-600"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-neutral-600 hover:bg-neutral-100"
            >
              <Shield className="h-4 w-4 text-brand-600" /> Admin Panel
            </Link>
          </div>

          <div className="mt-4 border-t border-neutral-100 pt-4">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
                className="btn-outline w-full text-red-600 hover:border-red-300 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" /> Sign Out ({user?.full_name?.split(' ')[0]})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-outline">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
