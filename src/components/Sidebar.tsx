import React from 'react';
import { useMusic } from '../context/MusicContext';
import { Home, Search, Library, Sparkles, ListMusic, Compass, Disc3, User } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export const Sidebar: React.FC<{ onOpenAIModal: () => void }> = ({ onOpenAIModal }) => {
  const {
    activeTab,
    setActiveTab,
    playlists,
    selectedPlaylistDetail,
    setSelectedPlaylistDetail,
    setSelectedTrackDetail,
    setSearchInitialMode,
    offlineRecords,
  } = useMusic();

  const navItems = [
    { id: 'home', label: 'Discover', icon: Home },
    { id: 'search', label: 'Global Search', icon: Search },
    { id: 'explore', label: 'Top Charts', icon: Compass },
    { id: 'library', label: 'Your Library', icon: Library },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const navigate = (tabId: string) => {
    if (tabId === 'search') {
      setSearchInitialMode('title');
    }
    setActiveTab(tabId);
    setSelectedPlaylistDetail(null);
    setSelectedTrackDetail(null);
  };

  return (
    <aside className="md:w-52 lg:w-60 bg-[#070709] border-r border-white/[0.08] flex-col h-screen select-none shrink-0 hidden md:flex">
      <div className="px-5 h-16 flex items-center gap-3 border-b border-white/[0.06]">
        <div className="w-8 h-8 rounded-lg bg-[#FF3358] flex items-center justify-center text-white shrink-0">
          <Disc3 className="w-4 h-4" />
        </div>
        <div className="min-w-0 leading-tight">
          <span className="block font-display font-bold text-lg tracking-tight text-[#F5F4F0] whitespace-nowrap leading-none">
            ZUNELORA
          </span>
          <span className="block text-[10px] tracking-[0.04em] text-[#9E9EA9] whitespace-nowrap mt-1 leading-none">
            Beyond the Sound.
          </span>
        </div>
      </div>

      <nav className="p-3 space-y-1" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-white/[0.09] text-white'
                  : 'text-[#9E9EA9] hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FF3358]' : ''}`} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === 'library' && offlineRecords.length > 0 && (
                <span className="font-mono text-[11px] tabular-nums text-[#9E9EA9]">
                  {offlineRecords.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-2 space-y-2">
        <button
          type="button"
          onClick={onOpenAIModal}
          className="w-full bg-[#15151B] hover:bg-[#1C1C24] border border-white/[0.09] text-[#F5F4F0] font-medium py-2.5 px-3.5 rounded-xl flex items-center gap-2.5 transition-colors text-sm whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FF3358] shrink-0" />
          <span>AI DJ Curator</span>
        </button>
        <PWAInstallButton />
      </div>

      <div className="mt-4 px-5 pt-4 border-t border-white/[0.06] flex-1 overflow-y-auto pb-28">
        <div className="text-xs font-semibold text-[#73737E] mb-2.5">Playlists</div>
        <div className="space-y-1">
          {playlists.map((pl) => {
            const isSelected = activeTab === 'playlist' && selectedPlaylistDetail?.id === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  setSelectedPlaylistDetail(pl);
                  setSelectedTrackDetail(null);
                  setActiveTab('playlist');
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-sm truncate transition-colors flex items-center gap-2.5 cursor-pointer ${
                  isSelected ? 'bg-white/[0.08] text-white font-semibold' : 'text-[#9E9EA9] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <ListMusic className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#FF3358]' : 'text-[#73737E]'}`} />
                <span className="truncate">{pl.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
