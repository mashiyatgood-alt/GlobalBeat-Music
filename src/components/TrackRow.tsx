import React, { useState } from 'react';
import { Track } from '../types';
import { useMusic } from '../context/MusicContext';
import {
  Play,
  Pause,
  Heart,
  Flame,
  Plus,
  Youtube,
  Check,
  Download,
  CheckCircle2,
  Loader2,
  HardDriveDownload,
  Share2,
  MoreHorizontal,
  User,
  ListPlus,
  ListEnd,
  Users,
} from 'lucide-react';
import { CoverArt } from './CoverArt';
import { formatCompactCount } from '../utils/musicLogic';

interface TrackRowProps {
  track: Track;
  index: number;
  queueContext: Track[];
}

export const TrackRow: React.FC<TrackRowProps> = ({ track, index, queueContext }) => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    toggleLikeTrack,
    hypeTrack,
    playlists,
    addTrackToPlaylist,
    switchToVideoMode,
    setSelectedTrackDetail,
    setActiveTab,
    isTrackSavedOffline,
    downloadingTrackIds,
    downloadTrackForOffline,
    downloadTrackToDevice,
    removeOfflineTrack,
    openShareModal,
    navigateToArtist,
    playTrackNext,
    addTrackToQueue,
    jamRoom,
    addTrackToJamQueue,
  } = useMusic();

  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  const isCurrent = currentTrack?.id === track.id;
  const isSavedOffline = isTrackSavedOffline(track.id);
  const downloadProgress = downloadingTrackIds[track.id];
  const isDownloading = downloadProgress !== undefined;

  const handlePlayClick = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, queueContext);
    }
  };

  const handleAdd = (playlistId: string, playlistTitle: string) => {
    addTrackToPlaylist(playlistId, track);
    setAddedFeedback(playlistTitle);
    setShowPlaylistMenu(false);
    setShowMobileMenu(false);
    setTimeout(() => setAddedFeedback(null), 2000);
  };

  return (
    <div
      className={`group relative flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-4 py-2.5 rounded-xl border transition-colors ${
        isCurrent
          ? 'bg-white/[0.08] border-white/[0.14]'
          : 'bg-[#121217]/70 hover:bg-[#181820] border-white/[0.06]'
      }`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
        <span className="hidden sm:inline-block w-6 text-right font-mono text-xs tabular-nums text-[#73737E] shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={handlePlayClick}
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className="relative w-11 h-11 rounded-lg bg-[#1C1C24] overflow-hidden shrink-0 cursor-pointer group/play"
        >
          <CoverArt src={track.coverUrl} alt={track.title} className="w-full h-full object-cover" />
          <div
            className={`absolute inset-0 bg-black/55 flex items-center justify-center transition-opacity ${
              isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
            }`}
          >
            {isCurrent && isPlaying ? (
              <Pause className="w-4 h-4 text-[#FF3358] fill-current" />
            ) : (
              <Play className="w-4 h-4 text-white fill-current ml-0.5" />
            )}
          </div>
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              setSelectedTrackDetail(track);
              setActiveTab('track-detail');
            }}
            data-no-translate="true"
            translate="no"
            className={`text-sm font-semibold truncate block max-w-full text-left hover:underline cursor-pointer ${
              isCurrent ? 'text-[#FF3358]' : 'text-[#F5F4F0]'
            }`}
          >
            {track.title}
          </button>
          <div className="text-xs text-[#9E9EA9] truncate flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => navigateToArtist(track.artist, track.coverUrl, track.genre)}
              data-no-translate="true"
              translate="no"
              className="truncate hover:text-white hover:underline cursor-pointer text-left max-w-[160px] sm:max-w-none"
            >
              {track.artist}
            </button>
            <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
            <span data-no-translate="true" translate="no" className="truncate hidden sm:inline">{track.album}</span>
            <span aria-hidden="true" className="hidden lg:inline shrink-0">
              ·
            </span>
            <span className="hidden lg:inline text-[#73737E] shrink-0">Audio + Video</span>
          </div>
        </div>
      </div>

      {/* Desktop & Landscape Tablet Controls (md+) */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {addedFeedback && (
          <span className="text-[11px] text-[#10B981] font-medium hidden md:inline-flex items-center gap-1">
            <Check className="w-3 h-3" /> Added
          </span>
        )}

        {/* Watch Video button (visible on all screens cleanly) */}
        <button
          type="button"
          onClick={() => switchToVideoMode(track)}
          aria-label={`Watch video for ${track.title}`}
          title="Watch video"
          className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-[#C5C5CE] hover:text-white transition-colors cursor-pointer min-h-[36px]"
        >
          <Youtube className="w-3.5 h-3.5 text-[#FF3358]" />
          <span className="hidden lg:inline">Video</span>
        </button>

        <button
          type="button"
          onClick={() => hypeTrack(track)}
          aria-label={`Hype ${track.title}`}
          className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-[#F5F4F0] tabular-nums transition-colors cursor-pointer"
        >
          <Flame className="w-3.5 h-3.5 text-[#FF3358]" />
          <span data-no-translate="true" translate="no">{formatCompactCount(track.hypeCount)}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            isSavedOffline ? removeOfflineTrack(track.id) : downloadTrackForOffline(track)
          }
          disabled={isDownloading}
          aria-label={
            isDownloading
              ? `Downloading ${track.title}`
              : isSavedOffline
              ? `Remove ${track.title} from offline storage`
              : `Download ${track.title} for offline listening`
          }
          title={
            isDownloading
              ? 'Downloading for offline listening...'
              : isSavedOffline
              ? 'Saved offline (click to remove)'
              : 'Download for offline listening'
          }
          className={`hidden md:flex p-2 rounded-lg transition-colors cursor-pointer items-center gap-1 ${
            isSavedOffline
              ? 'text-[#10B981] hover:text-[#34D399]'
              : 'text-[#73737E] hover:text-white'
          }`}
        >
          {isDownloading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#FF3358]" />
              {downloadProgress > 0 && (
                <span className="text-[10px] font-mono tabular-nums text-[#C5C5CE]">
                  {downloadProgress}%
                </span>
              )}
            </>
          ) : isSavedOffline ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Download className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => downloadTrackToDevice(track)}
          aria-label={`Download ${track.title} as MP3 to phone or computer`}
          title="Save MP3 to Phone / Computer"
          className="hidden md:inline-flex p-2 rounded-lg text-[#73737E] hover:text-[#FF3358] transition-colors cursor-pointer"
        >
          <HardDriveDownload className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => openShareModal(track)}
          aria-label={`Share ${track.title} with poster`}
          title="Share Song & Poster"
          className="hidden sm:inline-flex p-2 rounded-lg text-[#73737E] hover:text-[#FF3358] transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => toggleLikeTrack(track)}
          aria-label={track.isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            track.isLiked ? 'text-[#FF3358]' : 'text-[#73737E] hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${track.isLiked ? 'fill-current' : ''}`} />
        </button>

        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setShowPlaylistMenu((s) => !s)}
            aria-label={`Add ${track.title} to playlist`}
            className="p-2 rounded-lg text-[#73737E] hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>

          {showPlaylistMenu && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowPlaylistMenu(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-10 w-56 bg-[#16161D] border border-white/[0.12] rounded-xl shadow-2xl p-2 z-30 space-y-1">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#73737E]">Queue Actions</div>
                <button
                  type="button"
                  onClick={() => {
                    playTrackNext(track);
                    setShowPlaylistMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <ListEnd className="w-3.5 h-3.5 text-[#FF3358]" />
                  <span>Play Next</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addTrackToQueue(track);
                    setShowPlaylistMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5 text-[#9E9EA9]" />
                  <span>Add to Queue</span>
                </button>
                {jamRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      addTrackToJamQueue(track);
                      setShowPlaylistMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#FF8599] hover:bg-white/[0.08] cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#FF3358]" />
                    <span>Add to Jam Queue</span>
                  </button>
                )}
                <div className="pt-1 border-t border-white/[0.08]">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#73737E]">Add to playlist</div>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => handleAdd(pl.id, pl.title)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] truncate cursor-pointer"
                    >
                      {pl.title}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Mobile / Portrait Tablet Compact Overflow Menu (< md) */}
        <div className="relative md:hidden">
          <button
            type="button"
            onClick={() => setShowMobileMenu((s) => !s)}
            aria-label={`More actions for ${track.title}`}
            className="p-2 rounded-lg text-[#9E9EA9] hover:text-white transition-colors cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {showMobileMenu && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowMobileMenu(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-10 w-56 bg-[#16161D] border border-white/[0.12] rounded-xl shadow-2xl p-2 z-30 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    playTrackNext(track);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <ListEnd className="w-3.5 h-3.5 text-[#FF3358]" />
                  <span>Play Next</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addTrackToQueue(track);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5 text-[#9E9EA9]" />
                  <span>Add to Queue</span>
                </button>
                {jamRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      addTrackToJamQueue(track);
                      setShowMobileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#FF8599] hover:bg-white/[0.08] cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#FF3358]" />
                    <span>Queue in Jam Party</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    hypeTrack(track);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Flame className="w-3.5 h-3.5 text-[#FF3358]" /> Hype Track
                  </span>
                  <span className="font-mono text-[#9E9EA9]">{formatCompactCount(track.hypeCount)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    isSavedOffline ? removeOfflineTrack(track.id) : downloadTrackForOffline(track);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>{isSavedOffline ? 'Remove Offline Copy' : 'Save Offline in App'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTrackToDevice(track);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <HardDriveDownload className="w-3.5 h-3.5 text-[#FF3358]" />
                  <span>Save MP3 to Device</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openShareModal(track);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#9E9EA9]" />
                  <span>Share Song &amp; Poster</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateToArtist(track.artist, track.coverUrl, track.genre);
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#F5F4F0] hover:bg-white/[0.08] cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#9E9EA9]" />
                  <span>View Artist Profile</span>
                </button>
                <div className="pt-1 border-t border-white/[0.08]">
                  <div className="px-3 py-1 text-[10px] font-semibold text-[#73737E]">Add to Playlist</div>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => handleAdd(pl.id, pl.title)}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-[#D4D4DC] hover:bg-white/[0.08] truncate cursor-pointer"
                    >
                      + {pl.title}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <span data-no-translate="true" translate="no" className="font-mono text-xs tabular-nums text-[#73737E] w-10 text-right hidden sm:inline">
          {track.duration}
        </span>
      </div>
    </div>
  );
};
