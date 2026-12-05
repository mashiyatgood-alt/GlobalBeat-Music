import React from 'react';
import { useMusic } from '../context/MusicContext';
import { Home, Search, Compass, Library, User } from 'lucide-react';

export const MobileNav: React.FC = () => {
  const { activeTab, setActiveTab, setSelectedPlaylistDetail, setSelectedTrackDetail, currentTrack } = useMusic();

  const items = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'explore', label: 'Charts', icon: Compass },
    { id: 'library', label: 'Library', icon: Library },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className={`md:hidden fixed left-0 right-0 z-30 bg-[#0A0A0D]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center h-11 px-1 ${
        currentTrack ? 'bottom-14' : 'bottom-0'
      }`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            onClick={() => {
              setSelectedPlaylistDetail(null);
              setSelectedTrackDetail(null);
              setActiveTab(item.id);
            }}
            className={`min-h-[40px] flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              active ? 'text-[#FF3358]' : 'text-[#9E9EA9]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
