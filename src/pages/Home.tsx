import React, { useEffect, useMemo, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import { Play, Sparkles, ArrowRight, Sliders, Brain, Disc3, Loader2 } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/mockMusic';
import { CoverArt } from '../components/CoverArt';
import { TrackRow } from '../components/TrackRow';
import { TasteEditorModal } from '../components/TasteEditorModal';
import { formatCompactCount, rankTracksForUser } from '../utils/musicLogic';

export const Home: React.FC<{ onOpenAIModal: () => void }> = ({ onOpenAIModal }) => {
  const {
    user,
    tracks,
    recommendedTracks,
    isLoadingRecommendations,
    loadPersonalizedRecommendations,
    chartTracks,
    loadGlobalCharts,
    recentlyPlayed,
    playlists,
    playTrack,
    setSelectedPlaylistDetail,
    setActiveTab,
    setSearchQueryInput,
    setSearchInitialMode,
    searchGlobalMusic,
  } = useMusic();

  const [tasteFilter, setTasteFilter] = useState<string>('all');
  const [isTasteModalOpen, setIsTasteModalOpen] = useState(false);

  useEffect(() => {
    if (chartTracks.length === 0) {
      loadGlobalCharts('global');
    }
  }, []);

  useEffect(() => {
    setTasteFilter('all');
  }, [user?.id]);

  const genres = user?.favoriteGenres || [];
  const creators = user?.favoriteCreators || [];

  const personalizedQueue = useMemo(() => {
    const base = recommendedTracks.length > 0 ? recommendedTracks : tracks;
    return rankTracksForUser(base, genres, creators);
  }, [recommendedTracks, tracks, genres, creators]);

  const filteredPersonalTracks = useMemo(() => {
    if (tasteFilter === 'all') return personalizedQueue.slice(0, 8);
    const fLower = tasteFilter.toLowerCase();
    const matched = personalizedQueue.filter(
      (t) =>
        t.artist.toLowerCase().includes(fLower) ||
        t.title.toLowerCase().includes(fLower) ||
        t.genre.toLowerCase().includes(fLower) ||
        t.album.toLowerCase().includes(fLower) ||
        fLower.includes(t.genre.toLowerCase())
    );
    return (matched.length > 0 ? matched : personalizedQueue).slice(0, 8);
  }, [personalizedQueue, tasteFilter]);

  const heroTrack = personalizedQueue[0] || tracks[0];
  const heroArt = heroTrack?.coverUrl || HERO_BANNER_IMAGE;

  const spotlightList = useMemo(() => {
    const source = chartTracks.length > 0 ? chartTracks : tracks;
    return rankTracksForUser(source, genres, creators).slice(0, 6);
  }, [chartTracks, tracks, genres, creators]);

  const filterChips = useMemo(() => {
    const items = [...creators.slice(0, 3), ...genres.slice(0, 3)];
    return Array.from(new Set(items));
  }, [creators, genres]);

  const handleOpenMemorySearch = () => {
    setSearchInitialMode('memory');
    setActiveTab('search');
  };

  const handleCreatorExplore = (creatorName: string) => {
    setSearchInitialMode('title');
    setSearchQueryInput(creatorName);
    setActiveTab('search');
    searchGlobalMusic(creatorName, 'all');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12 pb-36">
      <TasteEditorModal isOpen={isTasteModalOpen} onClose={() => setIsTasteModalOpen(false)} />

      {/* Personalized First-Look Hero */}
      <section className="relative rounded-2xl overflow-hidden border border-white/[0.09] bg-[#121217]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 relative z-10">
            <div className="space-y-3">
              <div className="text-xs font-medium text-[#FF6B84] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span>Personal Stage for {user?.displayName || 'Listener'}</span>
                {genres.length > 0 && (
                  <span className="text-[#C5C5CE]">· {genres.slice(0, 2).join(' · ')}</span>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold text-[#F5F4F0] leading-[1.08] tracking-tight">
                {creators.length > 0
                  ? `Tuned to ${creators[0]} & your sound.`
                  : `Welcome back, ${user?.displayName || 'Listener'}.`}
              </h1>
              <p className="text-xs sm:text-sm md:text-base text-[#A8A8B3] max-w-xl leading-relaxed">
                {creators.length > 0 || genres.length > 0
                  ? `Curated around ${[...creators.slice(0, 2), ...genres.slice(0, 2)].join(', ')}—ready in full-length 320kbps audio, video, or offline storage.`
                  : 'Search millions of recordings worldwide, discover tracks from memory, and save songs for offline listening.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => playTrack(heroTrack, personalizedQueue)}
                className="bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl flex items-center gap-2 transition-colors text-xs sm:text-sm max-w-full cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span className="truncate">Play {heroTrack.title}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenMemorySearch}
                className="bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-[#F5F4F0] font-medium px-4 py-2.5 sm:py-3 rounded-xl flex items-center gap-2 transition-colors text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                <Brain className="w-4 h-4 text-[#FF3358]" />
                <span>Search by Memory</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTasteModalOpen(true)}
                className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#D4D4DC] hover:text-white font-medium px-3.5 py-2.5 sm:py-3 rounded-xl flex items-center gap-1.5 transition-colors text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5 text-[#9E9EA9]" />
                <span>Tune Taste</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-36 sm:h-56 lg:h-auto lg:min-h-[320px] overflow-hidden">
            <CoverArt
              src={heroArt}
              alt={heroTrack?.title || 'Personalized studio stage'}
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-l from-transparent via-[#121217]/40 to-[#121217]" />
          </div>
        </div>
      </section>

      {/* FIRST-LOOK PERSONALIZED RECOMMENDATIONS (Chosen Creators & Categories First!) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F4F0]">
              Recommended For {user?.displayName || 'You'}
            </h2>
            <p className="text-xs text-[#9E9EA9] mt-0.5">
              First-pick tracks matched to your selected categories &amp; creators
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadPersonalizedRecommendations(user)}
              className="text-xs font-semibold text-[#C5C5CE] hover:text-white px-3 py-1.5 rounded-lg bg-[#15151B] border border-white/[0.08] whitespace-nowrap cursor-pointer"
            >
              Refresh Mix
            </button>
            <button
              type="button"
              onClick={onOpenAIModal}
              className="text-xs font-semibold text-[#FF6B84] hover:text-white px-3 py-1.5 rounded-lg bg-[#FF3358]/10 border border-[#FF3358]/25 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI DJ</span>
            </button>
          </div>
        </div>

        {/* Interactive Taste Filter Tabs */}
        {filterChips.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setTasteFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                tasteFilter === 'all'
                  ? 'bg-white text-black'
                  : 'bg-[#131318] text-[#9E9EA9] hover:text-white border border-white/[0.07]'
              }`}
            >
              All For You
            </button>
            {filterChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setTasteFilter(chip)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  tasteFilter === chip
                    ? 'bg-[#FF3358] text-white'
                    : 'bg-[#131318] text-[#9E9EA9] hover:text-white border border-white/[0.07]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {isLoadingRecommendations && recommendedTracks.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2.5 bg-[#121217] rounded-2xl border border-white/[0.07]">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF3358]" />
            <p className="text-xs text-[#9E9EA9]">
              Building your personal feed from {creators.slice(0, 2).join(', ') || 'global soundscapes'}...
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredPersonalTracks.map((track, idx) => (
              <TrackRow
                key={`rec-${track.id}`}
                track={track}
                index={idx}
                queueContext={filteredPersonalTracks}
              />
            ))}
          </div>
        )}
      </section>

      {/* Creators You Follow Strip */}
      {creators.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Creators You Follow</h2>
              <p className="text-xs text-[#9E9EA9] mt-0.5">
                Tap any artist to open their complete catalog
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsTasteModalOpen(true)}
              className="text-xs font-semibold text-[#C5C5CE] hover:text-white whitespace-nowrap cursor-pointer"
            >
              Manage creators
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {creators.map((creator) => {
              const matchedTrack = personalizedQueue.find((t) =>
                t.artist.toLowerCase().includes(creator.toLowerCase())
              );
              return (
                <button
                  key={creator}
                  type="button"
                  onClick={() => handleCreatorExplore(creator)}
                  className="group text-left bg-[#121217] hover:bg-[#191922] border border-white/[0.07] rounded-xl p-3 transition-colors flex items-center gap-3 cursor-pointer"
                >
                  {matchedTrack?.coverUrl ? (
                    <CoverArt
                      src={matchedTrack.coverUrl}
                      alt={creator}
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[#1D1D26] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Disc3 className="w-4 h-4 text-[#FF3358]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white group-hover:text-[#FF3358] truncate">
                      {creator}
                    </div>
                    <div className="text-[10px] text-[#8E8E9B] truncate">Explore catalog</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Recently Played</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {recentlyPlayed.slice(0, 5).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track, recentlyPlayed)}
                className="group text-left bg-[#121217] hover:bg-[#191921] border border-white/[0.07] rounded-xl p-3 transition-colors cursor-pointer"
              >
                <div className="relative aspect-square rounded-lg overflow-hidden mb-2.5">
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="font-semibold text-sm text-[#F5F4F0] truncate">{track.title}</div>
                <div className="text-xs text-[#9E9EA9] truncate mt-0.5">{track.artist}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Live Global Trending (Taste-Ranked) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Live Global Streaming</h2>
            <p className="text-xs text-[#9E9EA9] mt-0.5">Real-time chart hits ready for instant playback</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className="text-xs font-semibold text-[#C5C5CE] hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>Explore charts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          {spotlightList.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queueContext={spotlightList} />
          ))}
        </div>
      </section>

      {/* Curated Editorial Playlists */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Editorial Collections</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                setSelectedPlaylistDetail(pl);
                setActiveTab('playlist');
              }}
              className="group text-left bg-[#121217] hover:bg-[#191921] border border-white/[0.07] rounded-2xl p-4 transition-colors flex flex-col cursor-pointer"
            >
              <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden mb-3.5">
                <CoverArt
                  src={pl.coverUrl}
                  alt={pl.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <h3 className="font-display font-bold text-base text-[#F5F4F0] group-hover:text-[#FF3358] transition-colors">
                {pl.title}
              </h3>
              <p className="text-xs text-[#9E9EA9] mt-1 line-clamp-2 leading-relaxed">{pl.description}</p>
              <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#73737E] tabular-nums w-full">
                <span>
                  {pl.trackIds.length} tracks · {pl.creatorName}
                </span>
                <span>{formatCompactCount(pl.likesCount)} likes</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
