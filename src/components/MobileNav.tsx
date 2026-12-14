import React from 'react';
import { useMusic } from '../context/MusicContext';
import { Home, Search, Compass, Library, User } from 'lucide-react';

export const MobileNav: React.FC = () => {
  const { activeTab, setActiveTab, setSelectedPlaylistDetail, setSelectedTrackDetail, uiLang } = useMusic();

  const isBn = uiLang === 'bn';
  const items = [
    { id: 'home', label: isBn ? 'হোম' : 'Home', icon: Home },
    { id: 'search', label: isBn ? 'খুঁজুন' : 'Search', icon: Search },
    { id: 'explore', label: isBn ? 'চার্ট' : 'Charts', icon: Compass },
    { id: 'library', label: isBn ? 'লাইব্রেরি' : 'Library', icon: Library },
    { id: 'profile', label: isBn ? 'প্রোফাইল' : 'Profile', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A0A0D]/95 backdrop-blur-xl border-t border-white/[0.08] grid grid-cols-5 items-center h-14 px-1"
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
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 py-1 rounded-lg text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              active ? 'text-[#FF3358]' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-full">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
