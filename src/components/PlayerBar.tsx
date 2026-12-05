import React, { useState } from 'react';
import { useMusic } from '../context/MusicContext';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Shuffle,
  Repeat,
  Heart,
  Flame,
  Maximize2,
  ListMusic,
  Youtube,
  Music2,
  Loader2,
  X,
} from 'lucide-react';
import { CoverArt } from './CoverArt';
import { formatDuration } from '../utils/musicLogic';

export const PlayerBar: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    isResolvingStream,
    currentTime,
    duration,
    volume,
    isShuffle,
    isRepeat,
    queue,
    playbackMode,
    switchToAudioMode,
    switchToVideoMode,
    togglePlay,
    seekTo,
    setVolume,
    toggleShuffle,
    toggleRepeat,
    playNext,
    playPrev,
    playTrack,
    toggleLikeTrack,
    hypeTrack,
    setIsCinemaOpen,
    setSelectedTrackDetail,
    setActiveTab,
  } = useMusic();

  const [showQueue, setShowQueue] = useState(false);

  if (!currentTrack) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-14 sm:h-16 md:h-20 bg-[#0D0D12]/95 backdrop-blur-xl border-t border-white/[0.08] px-2.5 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-4 z-40 text-[#F5F4F0] select-none">
      {/* Left: Track Info */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 sm:flex-initial sm:w-[190px] md:w-[210px] lg:w-1/4">
        <button
          type="button"
          onClick={() => {
            setSelectedTrackDetail(currentTrack);
            setActiveTab('track-detail');
          }}
          className="shrink-0 rounded-lg overflow-hidden cursor-pointer"
          aria-label={`View details for ${currentTrack.title}`}
        >
          <CoverArt src={currentTrack.coverUrl} alt={currentTrack.title} className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 object-cover" />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              setSelectedTrackDetail(currentTrack);
              setActiveTab('track-detail');
            }}
            className="font-semibold text-xs sm:text-sm text-white truncate block max-w-full hover:underline text-left cursor-pointer"
          >
            {currentTrack.title}
          </button>
          <p className="text-[11px] sm:text-xs text-[#9E9EA9] truncate">
            {isResolvingStream ? 'Loading full audio...' : currentTrack.artist}
          </p>
        </div>

        <div className="hidden lg:flex items-center gap-1.5 ml-1 shrink-0">
          <button
            type="button"
            onClick={() => toggleLikeTrack(currentTrack)}
            aria-label={currentTrack.isLiked ? 'Unlike song' : 'Like song'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              currentTrack.isLiked ? 'text-[#FF3358]' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${currentTrack.isLiked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => hypeTrack(currentTrack)}
            aria-label="Hype this track"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-[#F5F4F0] tabular-nums cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-[#FF3358]" />
            <span>{currentTrack.hypeCount}</span>
          </button>
        </div>
      </div>

      {/* Center: Playback Controls & Seekbar */}
      <div className="flex flex-col items-center gap-1 sm:gap-1.5 sm:flex-1 max-w-xl shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-4 md:gap-5">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Toggle shuffle"
            className={`hidden md:inline-flex transition-colors cursor-pointer ${
              isShuffle ? 'text-[#FF3358]' : 'text-[#73737E] hover:text-white'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={playPrev}
            aria-label="Previous track"
            className="text-[#C5C5CE] hover:text-white transition-colors p-1 cursor-pointer"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            {isResolvingStream ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={playNext}
            aria-label="Next track"
            className="text-[#C5C5CE] hover:text-white transition-colors p-1 cursor-pointer"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={toggleRepeat}
            aria-label="Toggle repeat"
            className={`hidden md:inline-flex transition-colors cursor-pointer ${
              isRepeat ? 'text-[#FF3358]' : 'text-[#73737E] hover:text-white'
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        <div className="w-full hidden sm:flex items-center gap-2 text-[11px] text-[#9E9EA9] font-mono tabular-nums">
          <span>{formatDuration(currentTime)}</span>
          <input
            type="range"
            aria-label="Audio progress"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => seekTo(Number(e.target.value))}
            className="flex-1 h-1 bg-white/[0.12] rounded-lg appearance-none cursor-pointer accent-[#FF3358]"
          />
          <span>{formatDuration(duration)}</span>
        </div>
      </div>

      {/* Right: Audio/Video Mode Switch, Queue, Cinema, Volume */}
      <div className="flex items-center gap-1 sm:gap-2 justify-end shrink-0 sm:w-[190px] md:w-[210px] lg:w-1/4">
        <div className="hidden sm:flex items-center p-0.5 bg-[#16161D] border border-white/[0.08] rounded-lg">
          <button
            type="button"
            onClick={switchToAudioMode}
            aria-label="Audio only mode"
            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              playbackMode === 'audio' ? 'bg-white text-black' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Music2 className="w-3 h-3" />
            <span className="hidden md:inline">Audio</span>
          </button>
          <button
            type="button"
            onClick={() => switchToVideoMode(currentTrack)}
            aria-label="Video mode"
            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              playbackMode === 'video' ? 'bg-[#FF3358] text-white' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Youtube className="w-3 h-3" />
            <span className="hidden md:inline">Video</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowQueue((q) => !q)}
          aria-label="Toggle play queue"
          title="Queue"
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            showQueue ? 'bg-[#FF3358]/20 text-[#FF3358]' : 'text-[#9E9EA9] hover:text-white'
          }`}
        >
          <ListMusic className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setIsCinemaOpen(true)}
          aria-label="Open Cinema Stage & Visualizer"
          title="Cinema Stage & Lyrics"
          className="p-2 rounded-lg text-[#9E9EA9] hover:text-white transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <div className="hidden xl:flex items-center gap-2 ml-1">
          <Volume2 className="w-4 h-4 text-[#9E9EA9]" />
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-20 h-1 bg-white/[0.12] rounded-lg appearance-none cursor-pointer accent-[#FF3358]"
          />
        </div>
      </div>

      {/* Queue Drawer */}
      {showQueue && (
        <div className="fixed sm:absolute bottom-28 sm:bottom-20 md:bottom-24 left-3 right-3 sm:left-auto sm:right-4 sm:w-80 max-h-80 sm:max-h-96 bg-[#131318] border border-white/[0.1] rounded-2xl shadow-2xl p-4 flex flex-col z-50">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <h3 className="font-display font-bold text-sm">Up Next ({queue.length})</h3>
            <button
              type="button"
              onClick={() => setShowQueue(false)}
              aria-label="Close queue"
              className="text-[#9E9EA9] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pt-2 space-y-1">
            {queue.map((t) => {
              const active = t.id === currentTrack.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => playTrack(t)}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors cursor-pointer ${
                    active ? 'bg-white/[0.1]' : 'hover:bg-white/[0.05]'
                  }`}
                >
                  <CoverArt src={t.coverUrl} alt={t.title} className="w-9 h-9 rounded-md object-cover shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-semibold truncate ${active ? 'text-[#FF3358]' : 'text-white'}`}>
                      {t.title}
                    </div>
                    <div className="text-[11px] text-[#9E9EA9] truncate">{t.artist}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
