import React, { useEffect, useRef, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Flame,
  Youtube,
  Music2,
  Mic2,
  Sliders,
  Timer,
  Radio,
  Download,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { CoverArt } from './CoverArt';
import { AudioVisualizer } from './AudioVisualizer';
import { formatDuration } from '../utils/musicLogic';
import { EQPreset } from '../types';

export const CinemaPlayerModal: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isCinemaOpen,
    setIsCinemaOpen,
    togglePlay,
    seekTo,
    playNext,
    playPrev,
    toggleLikeTrack,
    hypeTrack,
    playbackMode,
    switchToAudioMode,
    switchToVideoMode,
    videoBlockedNotice,
    activeYoutubeId,
    setVideoViewportRect,
    fetchLyricsForTrack,
    eqPreset,
    setEqPreset,
    sleepTimerMinutes,
    setSleepTimer,
    isTrackSavedOffline,
    downloadingTrackIds,
    downloadTrackForOffline,
    removeOfflineTrack,
  } = useMusic();

  const [lyricsText, setLyricsText] = useState('');
  const [loadingLyrics, setLoadingLyrics] = useState(false);
  const videoSlotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isCinemaOpen || !currentTrack) return;
    let cancelled = false;
    setLoadingLyrics(true);
    fetchLyricsForTrack(currentTrack).then((text) => {
      if (!cancelled) {
        setLyricsText(text);
        setLoadingLyrics(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isCinemaOpen, currentTrack?.id]);

  // Measure the exact Cinema video viewport slot so the persistent YouTube iframe aligns over it seamlessly
  useEffect(() => {
    if (!isCinemaOpen || playbackMode !== 'video') {
      setVideoViewportRect(null);
      return;
    }

    const updateRect = () => {
      const el = videoSlotRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setVideoViewportRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateRect) : null;
    if (ro && videoSlotRef.current) {
      ro.observe(videoSlotRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
      ro?.disconnect();
      setVideoViewportRect(null);
    };
  }, [isCinemaOpen, playbackMode, setVideoViewportRect]);

  if (!isCinemaOpen || !currentTrack) return null;

  const eqOptions: Array<{ id: EQPreset; label: string }> = [
    { id: 'flat', label: 'Studio Flat' },
    { id: 'bass', label: 'Bass Boost' },
    { id: 'vocal', label: 'Vocal Clear' },
    { id: 'electronic', label: 'Club / EDM' },
    { id: 'latenight', label: 'Late Night' },
  ];

  const sleepOptions: Array<number | null> = [null, 15, 30, 60];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07070A] text-[#F5F4F0] flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Cinema Now Playing Stage"
    >
      {/* Top Cinema Header */}
      <div className="h-16 px-6 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 text-xs text-[#9E9EA9]">
          <Radio className="w-4 h-4 text-[#FF3358]" />
          <span className="font-medium text-white">Cinema Stage</span>
          <span aria-hidden="true">·</span>
          <span>{playbackMode === 'video' ? 'Full Video Mode' : 'Full Audio Mode'}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Segmented Audio / Video Switch */}
          <div className="flex items-center gap-1 p-1 bg-[#131318] border border-white/[0.09] rounded-xl">
            <button
              type="button"
              onClick={switchToAudioMode}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                playbackMode === 'audio' ? 'bg-white text-black' : 'text-[#9E9EA9] hover:text-white'
              }`}
            >
              <Music2 className="w-3.5 h-3.5" />
              <span>Audio</span>
            </button>
            <button
              type="button"
              onClick={() => switchToVideoMode(currentTrack)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                playbackMode === 'video' ? 'bg-[#FF3358] text-white' : 'text-[#9E9EA9] hover:text-white'
              }`}
            >
              <Youtube className="w-3.5 h-3.5" />
              <span>Video</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsCinemaOpen(false)}
            aria-label="Close Cinema Mode"
            className="p-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Stage: Audio Visualizer & Cover OR Persistent YouTube Video Slot */}
        <div className="lg:col-span-7 space-y-4">
          <div
            ref={videoSlotRef}
            className="rounded-2xl overflow-hidden bg-[#121217] border border-white/[0.08] aspect-video flex items-center justify-center relative"
          >
            {playbackMode === 'video' && !videoBlockedNotice ? (
              <div className="text-xs text-[#9E9EA9]">Loading full video stream...</div>
            ) : (
              <div className="w-full h-full flex flex-col md:flex-row items-center justify-center gap-8 p-8 bg-gradient-to-br from-[#181820] to-[#0B0B0F]">
                <CoverArt
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className="w-48 h-48 md:w-56 md:h-56 rounded-xl object-cover shadow-2xl shrink-0"
                />
                <div className="flex-1 w-full space-y-4">
                  <div>
                    <div className="text-xs text-[#9E9EA9] mb-1">
                      {currentTrack.genre} · {currentTrack.year}
                    </div>
                    <h2 className="font-display text-2xl md:text-3xl font-bold text-white leading-tight">
                      {currentTrack.title}
                    </h2>
                    <p className="text-sm text-[#C5C5CE] mt-1">{currentTrack.artist}</p>
                    <p className="text-xs text-[#73737E] mt-0.5">{currentTrack.album}</p>
                  </div>
                  <AudioVisualizer isPlaying={isPlaying} barCount={36} />
                </div>
              </div>
            )}
          </div>

          {playbackMode === 'video' && videoBlockedNotice && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#15151C] border border-white/[0.1] text-xs text-[#D4D4DC]">
              <span className="flex-1 min-w-[200px]">{videoBlockedNotice}</span>
              <div className="flex items-center gap-2">
                {activeYoutubeId && (
                  <a
                    href={`https://www.youtube.com/watch?v=${activeYoutubeId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold whitespace-nowrap"
                  >
                    Open on YouTube
                  </a>
                )}
                <button
                  type="button"
                  onClick={switchToAudioMode}
                  className="px-3 py-1.5 rounded-lg bg-white text-black font-semibold whitespace-nowrap cursor-pointer"
                >
                  Switch to Full Audio
                </button>
              </div>
            </div>
          )}

          {/* Actions & Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => hypeTrack(currentTrack)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-semibold text-[#F5F4F0] flex items-center gap-1.5 tabular-nums cursor-pointer"
              >
                <Flame className="w-4 h-4 text-[#FF3358]" />
                <span>Hype {currentTrack.hypeCount}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleLikeTrack(currentTrack)}
                aria-label={currentTrack.isLiked ? 'Unlike song' : 'Like song'}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  currentTrack.isLiked
                    ? 'bg-[#FF3358]/15 border-[#FF3358]/40 text-[#FF3358]'
                    : 'bg-white/[0.06] border-white/[0.08] text-[#9E9EA9] hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${currentTrack.isLiked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() =>
                  isTrackSavedOffline(currentTrack.id)
                    ? removeOfflineTrack(currentTrack.id)
                    : downloadTrackForOffline(currentTrack)
                }
                disabled={downloadingTrackIds[currentTrack.id] !== undefined}
                aria-label={
                  isTrackSavedOffline(currentTrack.id)
                    ? 'Remove from offline storage'
                    : 'Download for offline listening'
                }
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isTrackSavedOffline(currentTrack.id)
                    ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#34D399]'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.08] text-[#F5F4F0]'
                }`}
              >
                {downloadingTrackIds[currentTrack.id] !== undefined ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF3358]" />
                    <span>Saving...</span>
                  </>
                ) : isTrackSavedOffline(currentTrack.id) ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Saved Offline</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Save Offline</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={playPrev}
                aria-label="Previous track"
                className="p-2 text-[#C5C5CE] hover:text-white cursor-pointer"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={playNext}
                aria-label="Next track"
                className="p-2 text-[#C5C5CE] hover:text-white cursor-pointer"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Continuous Progress Bar */}
          <div className="flex items-center gap-3 text-xs text-[#9E9EA9] font-mono tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <input
              type="range"
              aria-label="Seek audio position"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="flex-1 h-1.5 bg-white/[0.12] rounded-lg appearance-none cursor-pointer accent-[#FF3358]"
            />
            <span>{formatDuration(duration)}</span>
          </div>

          {/* Audio Studio Controls: 5-Band EQ & Sleep Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="bg-[#121217] border border-white/[0.08] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C5C5CE]">
                <Sliders className="w-3.5 h-3.5 text-[#FF3358]" />
                <span>Equalizer Profile</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {eqOptions.map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => setEqPreset(eq.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      eqPreset === eq.id
                        ? 'bg-[#FF3358] text-white'
                        : 'bg-white/[0.05] text-[#9E9EA9] hover:text-white'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#121217] border border-white/[0.08] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C5C5CE]">
                <Timer className="w-3.5 h-3.5 text-[#FF3358]" />
                <span>Sleep Timer</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sleepOptions.map((mins) => (
                  <button
                    key={String(mins)}
                    type="button"
                    onClick={() => setSleepTimer(mins)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                      sleepTimerMinutes === mins
                        ? 'bg-[#FF3358] text-white'
                        : 'bg-white/[0.05] text-[#9E9EA9] hover:text-white'
                    }`}
                  >
                    {mins === null ? 'Off' : `${mins}m`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Live Lyrics */}
        <div className="lg:col-span-5 bg-[#121217] border border-white/[0.08] rounded-2xl p-6 flex flex-col min-h-[300px] max-h-[540px]">
          <div className="flex items-center gap-2 pb-4 border-b border-white/[0.08]">
            <Mic2 className="w-4 h-4 text-[#FF3358]" />
            <h3 className="font-display font-bold text-base">Lyrics</h3>
          </div>
          <div className="flex-1 overflow-y-auto pt-4 whitespace-pre-line text-sm text-[#D4D4DC] leading-relaxed">
            {loadingLyrics
              ? 'Looking up lyrics...'
              : lyricsText || currentTrack.lyrics || 'No lyrics published for this recording yet.'}
          </div>
        </div>
      </div>
    </div>
  );
};
