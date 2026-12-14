import React, { useEffect, useRef, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import { Search, LogOut, Disc3, Sparkles, X, HelpCircle, Mic, Square, Loader2, Users } from 'lucide-react';
import { CoverArt } from './CoverArt';
import { PWAInstallButton } from './PWAInstallButton';
import { LanguagePicker } from './LanguagePicker';
import {
  startVoiceRecognition,
  VoiceCaptureStage,
  VoiceSessionController,
} from '../utils/voiceSearch';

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
    uiLang,
    setIsGuideOpen,
    jamRoom,
    setIsJamModalOpen,
  } = useMusic();

  const isBn = uiLang === 'bn';

  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [voiceStage, setVoiceStage] = useState<VoiceCaptureStage | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const voiceControllerRef = useRef<VoiceSessionController | null>(null);

  useEffect(() => {
    return () => {
      voiceControllerRef.current?.cancel();
    };
  }, []);

  const handleVoiceToggle = () => {
    if (voiceStage === 'listening') {
      // Second tap finishes recording and immediately transcribes!
      voiceControllerRef.current?.stopAndTranscribe();
      return;
    }
    if (voiceStage === 'transcribing') {
      return;
    }

    setVoiceNotice(null);
    setVoiceStage('listening');
    voiceControllerRef.current = startVoiceRecognition({
      lang: 'auto',
      onStageChange: (stage) => {
        setVoiceStage(stage);
      },
      onResult: (transcript) => {
        setSearchQueryInput(transcript);
        setSelectedPlaylistDetail(null);
        setSelectedTrackDetail(null);
        setSearchInitialMode('title');
        setActiveTab('search');
        setShowMobileSearch(false);
        searchGlobalMusic(transcript, 'all');
      },
      onError: (msg) => {
        setVoiceNotice(msg);
      },
      onEnd: () => {
        setVoiceStage(null);
        voiceControllerRef.current = null;
      },
    });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQueryInput.trim()) return;
    setSelectedPlaylistDetail(null);
    setSelectedTrackDetail(null);
    setSearchInitialMode('title');
    setActiveTab('search');
    setShowMobileSearch(false);
    searchGlobalMusic(searchQueryInput, 'all');
  };

  const micIcon =
    voiceStage === 'transcribing' ? (
      <Loader2 className="w-4 h-4 animate-spin text-[#FF3358]" />
    ) : voiceStage === 'listening' ? (
      <Square className="w-3.5 h-3.5 fill-current" />
    ) : (
      <Mic className="w-4 h-4" />
    );

  return (
    <header className="bg-[#0A0A0D]/90 backdrop-blur-md border-b border-white/[0.08] sticky top-0 z-30 shrink-0">
      <div className="h-14 sm:h-16 px-2.5 sm:px-6 lg:px-8 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Mobile Brand */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('home');
            setSelectedPlaylistDetail(null);
            setSelectedTrackDetail(null);
          }}
          className="flex items-center gap-1.5 md:hidden shrink-0 cursor-pointer"
          aria-label="Go to Home"
        >
          <div className="w-7 h-7 rounded-lg bg-[#FF3358] flex items-center justify-center text-white">
            <Disc3 className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-sm tracking-tight text-[#F5F4F0] whitespace-nowrap">
            ZUNELORA
          </span>
        </button>

        {/* Instant Global Internet Music Search Bar (sm+) — Flexbox layout prevents overlap */}
        <form
          onSubmit={handleQuickSearch}
          className="hidden sm:flex flex-1 max-w-xl items-center gap-1.5 bg-[#131318] border border-white/[0.09] focus-within:border-[#FF3358] rounded-xl pl-3.5 pr-1.5 py-1.5 min-w-0 transition-colors"
        >
          <label htmlFor="topbar-global-search" className="sr-only">
            Search any song or artist worldwide
          </label>
          <Search className="w-4 h-4 text-[#73737E] shrink-0" />
          <input
            id="topbar-global-search"
            type="search"
            value={searchQueryInput}
            onChange={(e) => setSearchQueryInput(e.target.value)}
            placeholder={
              voiceStage === 'listening'
                ? isBn
                  ? 'যেকোনো ভাষায় বলুন (শেষ হলে আবার চাপুন)...'
                  : 'Speak in any language (tap stop when done)...'
                : voiceStage === 'transcribing'
                ? isBn
                  ? 'ভয়েস বুঝে নিচ্ছি...'
                  : 'Processing your voice...'
                : isBn
                ? 'যেকোনো গান বা শিল্পীর নাম লিখে বা মুখে বলুন...'
                : 'Search any song, artist, or speak with mic...'
            }
            className="flex-1 min-w-0 bg-transparent py-1 text-sm text-[#F5F4F0] placeholder-[#6B6B76] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleVoiceToggle}
            disabled={voiceStage === 'transcribing'}
            aria-label={isBn ? 'মুখে বলে গান খুঁজুন' : 'Voice search in any language'}
            title={
              voiceStage === 'listening'
                ? isBn
                  ? 'বলা শেষ হলে চাপুন'
                  : 'Tap to finish speaking'
                : isBn
                ? 'যেকোনো ভাষায় মুখে বলে খুঁজুন'
                : 'Voice Search (All Languages)'
            }
            className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
              voiceStage === 'listening'
                ? 'bg-[#FF3358] text-white animate-pulse'
                : 'text-[#9E9EA9] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            {micIcon}
          </button>
          <button
            type="submit"
            className="bg-[#FF3358] hover:bg-[#E6294B] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBn ? 'খুঁজুন' : 'Search'}
          </button>
        </form>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto">
          <button
            type="button"
            onClick={() => setIsJamModalOpen(true)}
            aria-label={isBn ? 'বন্ধুদের সাথে একসাথে গান শুনুন (Jam Party)' : 'Live Listening Party (Jam Room)'}
            title={isBn ? 'একসাথে শুনুন (Jam)' : 'Live Jam Party'}
            className={`p-1.5 sm:px-2.5 sm:py-2 rounded-lg cursor-pointer min-w-[32px] min-h-[32px] sm:min-h-[36px] flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap border transition-colors ${
              jamRoom
                ? 'bg-[#FF3358]/20 border-[#FF3358]/50 text-[#FF6B84]'
                : 'bg-[#15151B] hover:bg-[#1D1D26] border-white/[0.1] text-[#D4D4DC] hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 text-[#FF3358]" />
            <span className="hidden lg:inline">
              {jamRoom ? `Jam · ${jamRoom.code}` : isBn ? 'একসাথে শুনুন' : 'Jam Party'}
            </span>
          </button>
          <LanguagePicker compact />
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            aria-label={isBn ? 'কীভাবে ব্যবহার করবেন গাইড দেখুন' : 'Open Beginner Guide'}
            title={isBn ? 'সহজ গাইড' : 'How to use'}
            className="bg-[#15151B] hover:bg-[#1D1D26] border border-white/[0.1] text-[#D4D4DC] hover:text-white p-1.5 sm:px-2.5 sm:py-2 rounded-lg cursor-pointer min-w-[32px] min-h-[32px] sm:min-h-[36px] flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 text-[#FF3358]" />
            <span className="hidden lg:inline">{isBn ? 'সহজ গাইড' : 'Guide'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowMobileSearch((v) => !v)}
            className="sm:hidden p-1.5 rounded-lg bg-[#15151B] border border-white/[0.1] text-[#F5F4F0] cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
            aria-label={showMobileSearch ? 'Close search bar' : 'Open Global Search'}
          >
            {showMobileSearch ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenAIModal}
            className="md:hidden bg-[#15151B] border border-white/[0.1] text-[#F5F4F0] p-1.5 rounded-lg cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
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
                aria-label={`Open ${user.displayName} profile`}
                className="flex items-center gap-2 bg-[#131318] hover:bg-[#1B1B22] border border-white/[0.08] p-0.5 sm:py-1 sm:px-1.5 sm:pr-3 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                className="hidden sm:flex p-2 rounded-lg text-[#9E9EA9] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer min-w-[36px] min-h-[36px] items-center justify-center"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Row */}
      {showMobileSearch && (
        <form onSubmit={handleQuickSearch} className="sm:hidden px-3 pb-3 flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-[#131318] border border-white/[0.1] focus-within:border-[#FF3358] rounded-xl pl-3 pr-1.5 py-1.5">
            <Search className="w-4 h-4 text-[#73737E] shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQueryInput}
              onChange={(e) => setSearchQueryInput(e.target.value)}
              placeholder={
                voiceStage === 'listening'
                  ? isBn
                    ? 'শুনছি, বলুন...'
                    : 'Listening...'
                  : voiceStage === 'transcribing'
                  ? isBn
                    ? 'বুঝে নিচ্ছি...'
                    : 'Transcribing...'
                  : isBn
                  ? 'যেকোনো গান বা শিল্পী খুঁজুন...'
                  : 'Search any song or artist...'
              }
              className="flex-1 min-w-0 bg-transparent py-0.5 text-sm text-[#F5F4F0] placeholder-[#6B6B76] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoiceToggle}
              disabled={voiceStage === 'transcribing'}
              aria-label={isBn ? 'মুখে বলে গান খুঁজুন' : 'Voice search'}
              className={`p-1.5 rounded-lg shrink-0 cursor-pointer ${
                voiceStage === 'listening' ? 'bg-[#FF3358] text-white animate-pulse' : 'text-[#9E9EA9] hover:text-white'
              }`}
            >
              {micIcon}
            </button>
          </div>
          <button
            type="submit"
            className="bg-[#FF3358] hover:bg-[#E6294B] text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBn ? 'খুঁজুন' : 'Search'}
          </button>
        </form>
      )}

      {/* Voice Search Permission / Status Helper Notice */}
      {voiceNotice && (
        <div className="px-3 sm:px-6 lg:px-8 pb-2 flex items-center justify-between gap-2 text-xs text-[#FF8599]">
          <span>{voiceNotice}</span>
          <button
            type="button"
            onClick={() => setVoiceNotice(null)}
            className="text-white/70 hover:text-white underline cursor-pointer shrink-0"
          >
            {isBn ? 'বন্ধ' : 'Dismiss'}
          </button>
        </div>
      )}
    </header>
  );
};

