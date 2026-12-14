import React, { useState } from 'react';
import { MusicProvider, useMusic } from './context/MusicContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { PlayerBar } from './components/PlayerBar';
import { MobileNav } from './components/MobileNav';
import { AuthModal } from './components/AuthModal';
import { AIPromptModal } from './components/AIPromptModal';
import { CinemaPlayerModal } from './components/CinemaPlayerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { BeginnerGuideModal } from './components/BeginnerGuideModal';
import { JamModal } from './components/JamModal';
import { DrivingModeModal } from './components/DrivingModeModal';
import { ErrorBoundary } from './components/ErrorBoundary';

import { Home } from './pages/Home';
import { Search } from './pages/Search';
import { Explore } from './pages/Explore';
import { Library } from './pages/Library';
import { Profile } from './pages/Profile';
import { TrackDetail } from './pages/TrackDetail';
import { PlaylistDetail } from './pages/PlaylistDetail';
import { ArtistDetail } from './pages/ArtistDetail';
import { ShareModal } from './components/ShareModal';

const MainContent: React.FC = () => {
  const {
    activeTab,
    selectedTrackDetail,
    selectedPlaylistDetail,
    selectedArtistId,
    sharingTrack,
    closeShareModal,
    isCinemaOpen,
    playbackMode,
    videoBlockedNotice,
    offlineError,
    clearOfflineError,
    toastMessage,
    dismissToast,
  } = useMusic();
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const mainRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTab, selectedTrackDetail?.id, selectedPlaylistDetail?.id, selectedArtistId]);

  const renderTab = () => {
    switch (activeTab) {
      case 'home':
        return <Home onOpenAIModal={() => setIsAIModalOpen(true)} />;
      case 'search':
        return <Search onOpenAIModal={() => setIsAIModalOpen(true)} />;
      case 'explore':
        return <Explore />;
      case 'library':
        return <Library />;
      case 'profile':
        return <Profile />;
      case 'track-detail':
        return <TrackDetail />;
      case 'playlist':
        return <PlaylistDetail />;
      case 'artist':
        return <ArtistDetail />;
      default:
        return <Home onOpenAIModal={() => setIsAIModalOpen(true)} />;
    }
  };

  const showVideoFrame =
    isCinemaOpen && playbackMode === 'video' && !videoBlockedNotice;

  return (
    <div className="flex h-screen bg-[#0A0A0D] text-[#F5F4F0] overflow-hidden">
      <AuthModal />
      <BeginnerGuideModal />
      <JamModal />
      <DrivingModeModal />
      <ShareModal track={sharingTrack} isOpen={Boolean(sharingTrack)} onClose={closeShareModal} />
      <AIPromptModal isOpen={isAIModalOpen} onClose={() => setIsAIModalOpen(false)} />
      <CinemaPlayerModal />
      {offlineError && (
        <div
          role="alert"
          className="fixed bottom-32 md:bottom-24 left-3 right-3 sm:left-auto sm:right-4 z-[70] max-w-sm bg-[#1A1418] border border-[#FF3358]/50 text-[#F5F4F0] text-xs px-4 py-3 rounded-xl shadow-2xl flex items-center justify-between gap-3"
        >
          <span>{offlineError}</span>
          <button
            type="button"
            onClick={clearOfflineError}
            className="text-[#FF3358] font-semibold hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {toastMessage && !offlineError && (
        <div
          role="status"
          onClick={dismissToast}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] max-w-[calc(100vw-1.5rem)] truncate bg-[#171720]/95 backdrop-blur-md border border-white/[0.14] text-[#F5F4F0] text-xs font-medium px-4 py-2.5 rounded-full shadow-2xl cursor-pointer"
        >
          {toastMessage}
        </div>
      )}

      {/* Persistent YouTube Full-Length Engine Host: hidden off-screen in Audio Mode, pixel-locked inside Cinema Stage slot in Video Mode */}
      <div
        id="globalbeat-yt-stage"
        style={
          showVideoFrame
            ? {
                position: 'fixed',
                top: '0px',
                left: '0px',
                width: '320px',
                height: '180px',
                opacity: 0,
                pointerEvents: 'none',
                zIndex: 55,
                borderRadius: '15px',
                overflow: 'hidden',
                willChange: 'transform',
              }
            : {
                position: 'fixed',
                top: '0px',
                left: '-9999px',
                width: '320px',
                height: '240px',
                opacity: 0,
                pointerEvents: 'none',
                zIndex: -1,
              }
        }
      >
        <div id="globalbeat-yt-embed" className="w-full h-full" />
      </div>

      <Sidebar onOpenAIModal={() => setIsAIModalOpen(true)} />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#0A0A0D]">
        <Navbar onOpenAIModal={() => setIsAIModalOpen(true)} />
        <OfflineIndicator />

        <main ref={mainRef} className="flex-1 overflow-y-auto overflow-x-hidden px-3 pt-4 pb-36 sm:px-6 sm:pt-6 sm:pb-36 md:pb-28 lg:px-8 lg:pt-8">
          {renderTab()}
        </main>
      </div>

      <MobileNav />
      <PlayerBar />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MusicProvider>
        <MainContent />
      </MusicProvider>
    </ErrorBoundary>
  );
}
