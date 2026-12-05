import React from 'react';
import { useMusic } from '../context/MusicContext';
import { Search, LogOut, Disc3, Sparkles } from 'lucide-react';
import { CoverArt } from './CoverArt';
import { PWAInstallButton } from './PWAInstallButton';

export const Navbar: React.FC<{ onOpenAIModal: () => void }> = ({ onOpenAIModal }) => {
  const {
    user,
    logout,
    setActiveTab,
    setSelectedPlaylistDetail,
    setSelectedTrackDetail,
    searchQueryInput,
    setSearchQueryInput,
    setSearchInitialMode,
    searchGlobalMusic,
  } = useMusic();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQueryInput.trim()) return;
    setSelectedPlaylistDetail(null);
    setSelectedTrackDetail(null);
    setSearchInitialMode('title');
    setActiveTab('search');
    searchGlobalMusic(searchQueryInput, 'all');
  };

  return (
    <header className="h-14 sm:h-16 bg-[#0A0A0D]/90 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30 shrink-0">
      {/* Mobile Brand */}
      <button
        type="button"
        onClick={() => {
          setActiveTab('home');
          setSelectedPlaylistDetail(null);
          setSelectedTrackDetail(null);
        }}
        className="flex items-center gap-2 md:hidden shrink-0 cursor-pointer"
        aria-label="Go to Home"
      >
        <div className="w-8 h-8 rounded-lg bg-[#FF3358] flex items-center justify-center text-white">
          <Disc3 className="w-4 h-4" />
        </div>
        <span className="font-display font-bold text-sm sm:text-base text-[#F5F4F0] whitespace-nowrap">
          GlobalBeat
        </span>
      </button>

      {/* Instant Global Internet Music Search Bar (sm+) + Compact Mobile Search Trigger */}
      <form onSubmit={handleQuickSearch} className="hidden sm:block flex-1 max-w-xl relative min-w-0">
        <label htmlFor="topbar-global-search" className="sr-only">
          Search any song or artist worldwide
        </label>
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
        <input
          id="topbar-global-search"
          type="search"
          value={searchQueryInput}
          onChange={(e) => setSearchQueryInput(e.target.value)}
          placeholder="Search any song, artist, or album worldwide..."
          className="w-full bg-[#131318] border border-white/[0.09] rounded-xl pl-10 pr-20 py-2 text-sm text-[#F5F4F0] placeholder-[#6B6B76] focus:outline-none focus:border-[#FF3358]"
        />
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#FF3358] hover:bg-[#E6294B] text-white text-xs font-semibold px-3 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          Search
        </button>
      </form>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
        <button
          type="button"
          onClick={() => {
            setSelectedPlaylistDetail(null);
            setSelectedTrackDetail(null);
            setSearchInitialMode('title');
            setActiveTab('search');
          }}
          className="sm:hidden p-2 rounded-lg bg-[#15151B] border border-white/[0.1] text-[#F5F4F0] cursor-pointer"
          aria-label="Open Global Search"
        >
          <Search className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onOpenAIModal}
          className="md:hidden bg-[#15151B] border border-white/[0.1] text-[#F5F4F0] p-2 rounded-lg cursor-pointer"
          aria-label="Open AI DJ"
        >
          <Sparkles className="w-4 h-4 text-[#FF3358]" />
        </button>
        <div className="md:hidden">
          <PWAInstallButton compact />
        </div>

        {user && (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedPlaylistDetail(null);
                setSelectedTrackDetail(null);
                setActiveTab('profile');
              }}
              className="flex items-center gap-2 bg-[#131318] hover:bg-[#1B1B22] border border-white/[0.08] py-1 px-1.5 sm:pr-3 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CoverArt
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-7 h-7 rounded-lg object-cover shrink-0"
              />
              <span className="text-xs font-semibold text-[#F5F4F0] hidden sm:inline max-w-[120px] truncate">
                {user.displayName}
              </span>
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 rounded-lg text-[#9E9EA9] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
