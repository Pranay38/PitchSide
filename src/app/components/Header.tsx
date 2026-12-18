"use client";

import { useEffect, useState, Suspense } from "react";
import { Link, useNavigate } from "@/lib/router-compat";
import { useTheme } from "../hooks/useTheme";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { DesktopCommandPalette } from "./DesktopCommandPalette";
import { getClubByName } from "../data/clubs";
import { Heart, House, Menu, Search, X, LogIn, ShieldAlert, User, Briefcase } from "lucide-react";
import { PillNav } from "./PillNav";
import { BriefcaseDrawer } from "./BriefcaseDrawer";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { topicPath } from "../lib/contentPaths";
import {
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { ClubOnboardingModal } from "./ClubOnboardingModal";

import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";

function ArchiveQuerySync({ onQuery }: { onQuery: (query: string) => void }) {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    if (pathname === "/archive") onQuery(search?.get("q") || "");
  }, [pathname, search, onQuery]);
  return null;
}


/** Returns true if Clerk string is configured */
function useClerkAvailable(): boolean {
  // @ts-ignore
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return typeof key === "string" && key.length > 0;
}

function AuthButton({ compact = false }: { compact?: boolean }) {
  const clerkAvailable = useClerkAvailable();
  if (!clerkAvailable) {
    return (
      <Link to="/admin" className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#16A34A]/10 hover:bg-[#16A34A]/20 text-[#16A34A] text-sm font-bold transition-colors duration-200">
        <ShieldAlert className="w-3.5 h-3.5" />
        Admin
      </Link>
    );
  }
  return <AuthButtonInner compact={compact} />;
}

function AuthButtonInner({ compact = false }: { compact?: boolean }) {
  const { isSignedIn, isLoaded } = useUser();
  // Clerk can resolve before React hydrates the server's signed-out markup.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (mounted && isLoaded && isSignedIn) {
    return (
      <div className="flex items-center gap-2">
        {!compact && (
          <Link to="/profile" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16A34A]/10 text-[#16A34A] hover:bg-[#16A34A]/20 transition-colors font-bold text-sm">
            <User className="w-4 h-4" />
            <span>Profile</span>
          </Link>
        )}
        <UserButton>
          <UserButton.MenuItems>
            <UserButton.Link
              label="My Profile"
              labelIcon={<User className="w-4 h-4" />}
              href="/profile"
            />
          </UserButton.MenuItems>
        </UserButton>
      </div>
    );
  }

  if (compact) {
    return (
      <Link to="/sign-in">
        <button
          className="group relative inline-flex h-8 w-24 items-center justify-center overflow-hidden rounded-full bg-[#0F172A] p-[1px] text-[11px] font-black uppercase tracking-wider text-white shadow-md active:scale-95 transition-transform"
          aria-label="Log in"
        >
          <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#0F172A_0%,#16A34A_50%,#0F172A_100%)]" />
          <span className="inline-flex h-full w-full items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-3 py-1 backdrop-blur-3xl transition-colors group-hover:bg-[#0F172A]/80">
            <LogIn className="h-3 w-3 text-[#16A34A] transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
            Log in
          </span>
        </button>
      </Link>
    );
  }

  return (
    <Link to="/sign-in">
      <button className="group relative inline-flex h-10 w-28 sm:h-11 sm:w-32 items-center justify-center overflow-hidden rounded-full bg-[#0F172A] p-[1px] font-black uppercase tracking-widest text-[#F8FAFC] shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 hover:shadow-[#16A34A]/20">
        <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#0F172A_0%,#16A34A_50%,#0F172A_100%)] opacity-80 group-hover:opacity-100 transition-opacity" />
        <span className="inline-flex h-full w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] px-4 py-1 text-xs sm:text-sm backdrop-blur-3xl transition-colors group-hover:bg-[#0F172A]/90">
          <LogIn className="h-3.5 w-3.5 text-[#16A34A] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:scale-110" />
          Log in
        </span>
      </button>
    </Link>
  );
}

interface HeaderProps {
  onChangeClub?: () => void;
  favoriteClub?: string | null;
}

export function Header({ onChangeClub, favoriteClub }: HeaderProps) {
  useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clubPickerOpen, setClubPickerOpen] = useState(false);

  const [briefcaseOpen, setBriefcaseOpen] = useState(false);
  const [archiveQuery, setArchiveQuery] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const club = favoriteClub ? getClubByName(favoriteClub) : null;
  const { savedPosts, fanClub } = useUserPreferences();
  const activeClubName = favoriteClub || fanClub?.name;

  const navLinks = [
    { to: "/archive", label: "Latest", icon: <House className="w-4 h-4" /> },
    { to: "/archive?kind=opinion", label: "Opinions" },
    { to: "/learn", label: "Learn" },
    { to: "/stories", label: "Stories" },
  ];

  const pillNavItems = navLinks.map(link => ({
    href: link.to,
    label: link.label,
    icon: link.icon
  }));


  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleArchiveSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (archiveQuery.trim()) {
      params.set("q", archiveQuery.trim());
    }
    navigate(params.toString() ? `/archive?${params.toString()}` : "/archive");
    setMobileOpen(false);
  };

  return (
    <>
      <Suspense fallback={null}><ArchiveQuerySync onQuery={setArchiveQuery} /></Suspense>
      <ClubOnboardingModal open={clubPickerOpen} onClose={() => setClubPickerOpen(false)} />
      <BriefcaseDrawer isOpen={briefcaseOpen} onClose={() => setBriefcaseOpen(false)} />
      
      {/* Network Bar */}
      <div className="hidden lg:flex w-full bg-[#0F172A] text-white py-1.5 px-6 items-center justify-between text-[11px] font-bold uppercase tracking-widest relative z-50">
        <div className="flex items-center gap-6">
          <span className="text-[#16A34A]">Touchline Network</span>
          <Link to="/about" className="hover:text-gray-300 transition-colors">What is The Touchline?</Link>
        </div>
        <div className="flex items-center gap-6">
          <a href="https://x.com/TouchlineDribbl" target="_blank" rel="noreferrer" className="hover:text-[#16A34A] transition-colors">Twitter</a>
          <a href="https://instagram.com/thetouchlinedribble" target="_blank" rel="noreferrer" className="hover:text-[#16A34A] transition-colors">Instagram</a>
          <Link to="/subscribe" className="hover:text-gray-300 transition-colors">Newsletter</Link>
        </div>
      </div>

      {/* Removed gradient accent line */}
      <header className={`sticky top-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${
        isScrolled 
          ? "glass shadow-sm dark:shadow-none bg-white/70 dark:bg-black/40 backdrop-blur-xl border-b border-gray-200/50 dark:border-white/5 ghost-border-dark" 
          : "bg-white/60 dark:bg-black/40 backdrop-blur-xl border-b border-gray-200/30 dark:border-white/5 md:border-transparent"
      }`}>
        <div className={`w-full max-w-7xl mx-auto px-4 lg:px-6 flex items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${
          isScrolled ? "py-2" : "py-3.5"
        }`}>
          {/* Logo */}
          <Link to="/" className="group flex items-center gap-2.5 min-w-0 sm:shrink-0">
            <div className="relative">
              <Image src="/logo.png" width={36} height={36} alt="" className="w-9 h-9 object-contain rounded-lg group-hover:scale-110 transition-transform duration-300" />
              <div className="absolute inset-0 rounded-lg bg-[#16A34A]/0 group-hover:bg-[#16A34A]/10 transition-colors duration-300" />
            </div>
            <span className="max-w-28 sm:max-w-none xl:max-w-36 text-base leading-none sm:text-xl xl:text-lg font-extrabold font-headline text-[#1A1A1A] dark:text-[#EDEDED] transition-all duration-500 ">
              The Touchline Dribble
            </span>
          </Link>

          {/* Desktop Nav - Centered with PillNav */}
          <div className="hidden xl:flex flex-1 justify-center px-4 2xl:px-4"
            style={{
              "--pill-base": "rgba(22, 163, 74, 0.1)",
              "--pill-bg": "transparent",
              "--pill-hover-text": "#16A34A",
              "--pill-text": "currentColor",
              "--pill-pad-x": "9px",
            } as React.CSSProperties}
          >
            <PillNav 
              items={pillNavItems}
              initialLoadAnimation={true}
              className="text-[#475569] dark:text-gray-300 w-full justify-center flex"
            />
          </div>

          {/* Desktop Right side — Login right after nav, then utilities */}
          <div className="hidden xl:flex items-center justify-end gap-2 lg:gap-3 flex-shrink-0 relative z-10">
            <AuthButton />
            <Suspense fallback={null}><DesktopCommandPalette /></Suspense>

            {/* Club badge */}
            {favoriteClub && (
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg glass-card">
                {club?.logo ? (
                  <Image src={club.logo} width={20} height={20} alt={favoriteClub} className="w-5 h-5 object-contain" />
                ) : (
                  <Heart className="w-4 h-4 text-[#16A34A]" />
                )}
                <span className="sr-only">
                  {favoriteClub}
                </span>
              </div>
            )}

            {/* Change club */}
            {(
              <button
                onClick={() => onChangeClub ? onChangeClub() : setClubPickerOpen(true)}
                className="text-sm text-[#64748B] dark:text-gray-400 hover:text-[#16A34A] transition-colors font-medium"
              >
                {activeClubName ? "Change club" : "Choose club"}
              </button>
            )}

            <details className="relative text-sm">
              <summary className="cursor-pointer min-h-11 flex items-center font-semibold">More</summary>
              <div className="absolute right-0 top-full z-50 w-52 rounded-xl border border-border bg-background p-2 shadow-xl">
                {[['/glossary', 'Football glossary'], ['/football-tactics', 'Tactical concepts'], ['/collections', 'Collections'], ['/about', 'About'], ['/tactics', 'Tactical board']].map(([href, label]) => <Link key={href} to={href} className="block rounded-lg p-3 hover:bg-secondary">{label}</Link>)}
              </div>
            </details>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={() => setBriefcaseOpen(true)}
                className="relative p-2 text-gray-400 hover:text-[#16A34A] hover:bg-[#16A34A]/10 rounded-full transition-colors"
                aria-label="Open Briefcase"
              >
                <Briefcase className="w-[18px] h-[18px]" strokeWidth={2.5} />
                {savedPosts.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white dark:border-[#0F172A] rounded-full"></span>
                )}
              </button>
              <NotificationBell />
            </div>
          </div>

          {/* Mobile: hamburger + login */}
          <div className="flex xl:hidden shrink-0 items-center gap-1 relative z-10">
            {favoriteClub && club?.logo && (
              <Image src={club.logo} width={20} height={20} alt={favoriteClub} className="w-5 h-5 object-contain" />
            )}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1E293B] rounded-full transition-colors duration-200"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <AuthButton compact />
          </div>
        </div>

          {/* Mobile menu full-screen overlay */}
          {mobileOpen && (
            <div className="xl:hidden absolute inset-x-0 top-full h-[calc(100dvh-64px)] z-40 bg-background border-t border-white/10 dark:border-white/5 px-6 py-6 overflow-y-auto animate-float-in flex flex-col gap-6">
              <form onSubmit={handleArchiveSearch} className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0F172A]">
                <Search className="w-4 h-4 text-[#94A3B8]" />
                <input
                  type="search"
                  value={archiveQuery}
                  onChange={(event) => setArchiveQuery(event.target.value)}
                  placeholder="Search archive"
                  className="flex-1 bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] dark:text-white"
                />
              </form>
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  aria-label={link.label}
                  className="block text-2xl font-headline text-[#1A1A1A] dark:text-[#EDEDED] hover:text-[#16A34A] transition-colors py-2"
                >
                  {link.label}
                </Link>
              ))}

              <div className="flex flex-wrap gap-4 border-t border-border py-3 text-sm">
                <Link to="/glossary" onClick={() => setMobileOpen(false)}>Football glossary</Link>
                <Link to="/football-tactics" onClick={() => setMobileOpen(false)}>Tactical concepts</Link>
                <Link to="/collections" onClick={() => setMobileOpen(false)}>Collections</Link>
                <Link to="/about" onClick={() => setMobileOpen(false)}>About</Link>
              </div>
              {favoriteClub && (
                <div className="flex items-center gap-2 py-2">
                  {club?.logo && <Image src={club.logo} width={20} height={20} alt={favoriteClub} className="w-5 h-5 object-contain" />}
                  <span className="text-sm font-semibold text-[#16A34A]">{favoriteClub}</span>
                </div>
              )}

              {(
                <button
                  onClick={() => { if (onChangeClub) onChangeClub(); else setClubPickerOpen(true); setMobileOpen(false); }}
                  className="block w-full text-left text-sm text-[#64748B] dark:text-gray-400 hover:text-[#16A34A] transition-colors font-medium py-2"
                >
                  {favoriteClub ? "Change Club" : "Select Club"}
                </button>
              )}

              <div className="flex items-center gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                <ThemeToggle />
                <button
                  onClick={() => {
                    setBriefcaseOpen(true);
                    setMobileOpen(false);
                  }}
                  className="relative p-2 text-gray-400 hover:text-[#16A34A] hover:bg-[#16A34A]/10 rounded-full transition-colors"
                  aria-label="Open Briefcase"
                >
                  <Briefcase className="w-[18px] h-[18px]" strokeWidth={2.5} />
                  {savedPosts.length > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white dark:border-[#0F172A] rounded-full"></span>
                  )}
                </button>
                <NotificationBell />
              </div>
            </div>
          )}
        </header>


    </>
  );
}
