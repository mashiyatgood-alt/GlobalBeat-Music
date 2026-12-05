import React, { useState } from 'react';
import { useMusic } from '../context/MusicContext';
import { Heart, ListMusic, Plus, Clock, HardDrive, Trash2, Play, Pause } from 'lucide-react';
import { CoverArt } from '../components/CoverArt';
import { TrackRow } from '../components/TrackRow';
import { formatBytes, calculateStoragePercent } from '../utils/musicLogic';

export const Library: React.FC = () => {
  const {
    tracks,
    recentlyPlayed,
    playlists,
    createPlaylist,
    deletePlaylist,
    setSelectedPlaylistDetail,
    setActiveTab,
    offlineRecords,
    offlineStorageSummary,
    removeOfflineTrack,
    clearOfflineVault,
    playTrack,
    togglePlay,
    currentTrack,
    isPlaying,
  } = useMusic();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDeletePlaylistId, setConfirmDeletePlaylistId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  const likedTracks = tracks.filter((t) => t.isLiked);
  const offlineTracksQueue = offlineRecords.map((r) => r.track);
  const storagePercent = calculateStoragePercent(
    offlineStorageSummary.trackBytes,
    offlineStorageSummary.quotaBytes
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPlaylist(title, description, coverUrl);
    setTitle('');
    setDescription('');
    setCoverUrl('');
    setShowCreateModal(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-36">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F5F4F0]">Your Library</h1>
          <p className="text-xs md:text-sm text-[#9E9EA9] mt-1">
            Offline downloads, device storage manager, playlists, and liked recordings
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 text-xs transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {/* Offline Vault & Device Storage Manager */}
      <section className="bg-[#121217] border border-white/[0.08] rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF3358]/15 border border-[#FF3358]/30 flex items-center justify-center text-[#FF3358] shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F5F4F0]">
                Offline Downloads ({offlineRecords.length})
              </h2>
              <p className="text-xs text-[#9E9EA9]">
                Saved inside your device&apos;s app storage for offline playback ·{' '}
                <span className="font-mono text-[#D4D4DC] tabular-nums">
                  {formatBytes(offlineStorageSummary.trackBytes)}
                </span>{' '}
                used
                {offlineStorageSummary.quotaBytes
                  ? ` of ${formatBytes(offlineStorageSummary.quotaBytes)} available`
                  : ''}
              </p>
            </div>
          </div>

          {offlineRecords.length > 0 && (
            <button
              type="button"
              onClick={clearOfflineVault}
              className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-[#FF3358]/20 border border-white/[0.08] text-xs font-semibold text-[#C5C5CE] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#FF3358]" />
              <span>Clear All Storage</span>
            </button>
          )}
        </div>

        {/* Storage Usage Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full h-2 rounded-full bg-white/[0.07] overflow-hidden">
            <div
              className="h-full bg-[#FF3358] transition-all duration-300"
              style={{
                width: `${
                  offlineRecords.length > 0 ? Math.max(2, storagePercent) : 0
                }%`,
              }}
            />
          </div>
          <p className="text-[11px] text-[#73737E]">
            Downloads stay locally on your device inside GlobalBeat. Delete any track below anytime to free up storage.
          </p>
        </div>

        {offlineRecords.length === 0 ? (
          <div className="bg-[#0A0A0D]/70 border border-white/[0.06] rounded-xl p-6 text-center">
            <p className="text-xs text-[#9E9EA9]">
              No offline songs downloaded yet. Tap the download icon on any song to store it locally for offline playback.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {offlineRecords.map((rec, idx) => {
              const isCurrent = currentTrack?.id === rec.track.id;
              return (
                <div
                  key={rec.id}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                    isCurrent
                      ? 'bg-white/[0.08] border-white/[0.15]'
                      : 'bg-[#0A0A0D]/70 hover:bg-[#171720] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-6 text-right font-mono text-xs tabular-nums text-[#73737E] shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        isCurrent ? togglePlay() : playTrack(rec.track, offlineTracksQueue)
                      }
                      aria-label={
                        isCurrent && isPlaying
                          ? `Pause ${rec.track.title}`
                          : `Play offline ${rec.track.title}`
                      }
                      className="relative w-11 h-11 rounded-lg bg-[#1C1C24] overflow-hidden shrink-0 cursor-pointer"
                    >
                      <CoverArt
                        src={rec.track.coverUrl}
                        alt={rec.track.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 text-[#FF3358] fill-current" />
                        ) : (
                          <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                        )}
                      </div>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-semibold truncate ${
                          isCurrent ? 'text-[#FF3358]' : 'text-[#F5F4F0]'
                        }`}
                      >
                        {rec.track.title}
                      </div>
                      <div className="text-xs text-[#9E9EA9] flex items-center gap-1.5 min-w-0">
                        <span className="truncate min-w-0">{rec.track.artist}</span>
                        <span aria-hidden="true" className="shrink-0">·</span>
                        <span className="font-mono tabular-nums text-[#10B981] shrink-0">
                          {formatBytes(rec.sizeBytes)}
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
                        <span className="hidden sm:inline shrink-0">Offline Ready</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-[#73737E] hidden sm:inline">
                      {rec.track.duration}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOfflineTrack(rec.id)}
                      aria-label={`Delete ${rec.track.title} from offline storage`}
                      title="Delete download to free storage"
                      className="p-2 rounded-lg text-[#9E9EA9] hover:text-[#FF3358] hover:bg-[#FF3358]/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Playlists */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ListMusic className="w-4 h-4 text-[#FF3358]" />
          <h2 className="font-display text-lg font-bold text-[#F5F4F0]">
            Playlists ({playlists.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {playlists.map((pl) => {
            const isConfirming = confirmDeletePlaylistId === pl.id;
            return (
              <div
                key={pl.id}
                className="group bg-[#121217] hover:bg-[#191921] border border-white/[0.07] rounded-2xl p-4 transition-colors flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlaylistDetail(pl);
                    setActiveTab('playlist');
                  }}
                  className="text-left flex-1 flex flex-col cursor-pointer"
                >
                  <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden mb-3">
                    <CoverArt
                      src={pl.coverUrl}
                      alt={pl.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="font-display font-bold text-base text-[#F5F4F0] group-hover:text-[#FF3358] transition-colors">
                    {pl.title}
                  </h3>
                  <p className="text-xs text-[#9E9EA9] mt-1 line-clamp-2">{pl.description}</p>
                </button>
                <div className="mt-3 pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2 text-xs text-[#73737E] tabular-nums w-full">
                  <span className="truncate">
                    {pl.trackIds.length} tracks · {pl.creatorName}
                  </span>
                  {!isConfirming ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePlaylistId(pl.id)}
                      aria-label={`Delete playlist ${pl.title}`}
                      className="p-1.5 rounded-lg text-[#73737E] hover:text-[#FF3358] hover:bg-[#FF3358]/10 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeletePlaylistId(null);
                          deletePlaylist(pl.id);
                        }}
                        className="px-2 py-1 rounded-md bg-[#FF3358] text-white font-semibold text-[11px] cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePlaylistId(null)}
                        className="px-2 py-1 rounded-md text-[#9E9EA9] hover:text-white text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Liked Songs */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#FF3358] fill-current" />
          <h2 className="font-display text-lg font-bold text-[#F5F4F0]">
            Liked Songs ({likedTracks.length})
          </h2>
        </div>

        {likedTracks.length === 0 ? (
          <div className="bg-[#121217] border border-white/[0.07] rounded-2xl p-8 text-center">
            <p className="text-xs text-[#9E9EA9]">
              No liked songs yet. Tap the heart icon on any track to keep it here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {likedTracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} queueContext={likedTracks} />
            ))}
          </div>
        )}
      </section>

      {/* Recently Played History */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#9E9EA9]" />
            <h2 className="font-display text-lg font-bold text-[#F5F4F0]">
              Recently Played ({recentlyPlayed.length})
            </h2>
          </div>
          <div className="space-y-2">
            {recentlyPlayed.map((track, idx) => (
              <TrackRow key={`recent-${track.id}`} track={track} index={idx} queueContext={recentlyPlayed} />
            ))}
          </div>
        </section>
      )}

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070709]/85 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-pl-title"
        >
          <div className="w-full max-w-md bg-[#121217] border border-white/[0.1] rounded-2xl p-6 shadow-2xl text-[#F5F4F0]">
            <h3 id="create-pl-title" className="font-display text-xl font-bold mb-4">
              Create New Playlist
            </h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="pl-title-input" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                  Playlist title
                </label>
                <input
                  id="pl-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Midnight Drive"
                  className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                />
              </div>
              <div>
                <label htmlFor="pl-desc-input" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                  Description
                </label>
                <textarea
                  id="pl-desc-input"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Late night rhythms and vocals..."
                  className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                />
              </div>
              <div>
                <label htmlFor="pl-cover-input" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                  Cover image URL (optional)
                </label>
                <input
                  id="pl-cover-input"
                  type="url"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[#9E9EA9] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-5 py-2 rounded-xl text-xs cursor-pointer"
                >
                  Create Playlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
