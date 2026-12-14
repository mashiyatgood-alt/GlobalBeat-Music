import React, { useEffect, useMemo, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import type { Track } from '../types';
import {
  Play,
  Sparkles,
  ArrowRight,
  Sliders,
  Brain,
  Loader2,
  Flame,
  Radio,
  RotateCcw,
  X,
  Users,
  Wand2,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/mockMusic';
import { MOOD_CAPSULES, CONTEXT_ROUTINES } from '../data/tasteCatalog';
import { CoverArt } from '../components/CoverArt';
import { ArtistPortrait, primeArtistPortraitCache, useArtistPortraitUrl } from '../components/ArtistPortrait';
import { TrackRow } from '../components/TrackRow';
import { TasteEditorModal } from '../components/TasteEditorModal';
import { WeeklyReportCard } from '../components/WeeklyReportCard';
import {
  computeListeningReport,
  computeObsessedArtistProfile,
  computeTodayListeningStats,
  formatCompactCount,
  formatDuration,
  getCircadianState,
  pickCleanHeroTrackForArtist,
  rankTracksForUserAdaptive,
} from '../utils/musicLogic';

export const Home: React.FC<{ onOpenAIModal: () => void }> = ({ onOpenAIModal }) => {
  const {
    user,
    tracks,
    recommendedTracks,
    isLoadingRecommendations,
    handpickedUpdatedAt,
    handpickedBasisLabel,
    loadPersonalizedRecommendations,
    chartTracks,
    chartsUpdatedAt,
    chartsSourceLabel,
    loadGlobalCharts,
    recentlyPlayed,
    listeningHistory,
    playlists,
    currentTrack,
    playTrack,
    setSelectedPlaylistDetail,
    setActiveTab,
    setSearchQueryInput,
    setSearchInitialMode,
    searchGlobalMusic,
    launchMoodCapsule,
    activeMoodLabel,
    resumableSession,
    resumeLastSession,
    dismissResumeSession,
    isAutoRadioEnabled,
    toggleAutoRadio,
    uiLang,
    setIsGuideOpen,
    launchContextRoutine,
    setIsJamModalOpen,
    jamRoom,
    followedArtistIds,
  } = useMusic();

  const isBn = uiLang === 'bn';
  const [tasteFilter, setTasteFilter] = useState<string>('all');
  const [isTasteModalOpen, setIsTasteModalOpen] = useState(false);
  const [hideStarterCard, setHideStarterCard] = useState<boolean>(() => {
    try {
      return localStorage.getItem('globalbeat_hide_starter_v1') === '1';
    } catch {
      return false;
    }
  });

  const circadian = useMemo(() => getCircadianState(), []);
  const todayStats = useMemo(
    () => computeTodayListeningStats(listeningHistory),
    [listeningHistory]
  );
  const weekReport = useMemo(
    () => computeListeningReport(listeningHistory, Date.now(), 'week'),
    [listeningHistory]
  );

  useEffect(() => {
    if (chartTracks.length === 0) {
      loadGlobalCharts('global');
    }
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadGlobalCharts('global', { silent: true });
    }, 75_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setTasteFilter('all');
  }, [user?.id]);

  const genres = user?.favoriteGenres || [];
  const creators = user?.favoriteCreators || [];
  const likedTracksList = useMemo(() => tracks.filter((t) => t.isLiked), [tracks]);

  const personalizedQueue = useMemo(() => {
    const base = recommendedTracks.length > 0 ? recommendedTracks : tracks;
    return rankTracksForUserAdaptive(base, {
      favoriteGenres: genres,
      favoriteCreators: creators,
      listeningHistory,
      likedTracks: likedTracksList,
    });
  }, [recommendedTracks, tracks, genres, creators, listeningHistory, likedTracksList]);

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

  const obsessedArtist = useMemo(
    () =>
      computeObsessedArtistProfile({
        listeningHistory,
        likedTracks: likedTracksList,
        recentlyPlayed,
        followedArtistIds,
        favoriteCreators: creators,
        circadianWindow: circadian.windowId,
      }),
    [listeningHistory, likedTracksList, recentlyPlayed, followedArtistIds, creators, circadian.windowId]
  );

  const [heroPortraitUrl, setHeroPortraitUrl] = useState<string>('');
  const [obsessedOfficialTracks, setObsessedOfficialTracks] = useState<Track[]>([]);
  const cachedObsessedPortrait = useArtistPortraitUrl(obsessedArtist?.artistName);

  useEffect(() => {
    const artistName = obsessedArtist?.artistName;
    if (!artistName) {
      setHeroPortraitUrl('');
      setObsessedOfficialTracks([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/music/artist-portrait?name=${encodeURIComponent(artistName)}&withTracks=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.portraitUrl === 'string' && data.portraitUrl) {
          setHeroPortraitUrl(data.portraitUrl);
          primeArtistPortraitCache(artistName, data.portraitUrl);
        } else {
          setHeroPortraitUrl('');
        }
        if (Array.isArray(data.topTracks)) {
          setObsessedOfficialTracks(data.topTracks);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [obsessedArtist?.artistName]);

  const heroTrack = useMemo(() => {
    const pool = [...obsessedOfficialTracks, ...personalizedQueue, ...tracks];
    if (obsessedArtist?.artistName) {
      const cleanOfficialPick = pickCleanHeroTrackForArtist(pool, obsessedArtist.artistName);
      if (cleanOfficialPick) return cleanOfficialPick;
    }
    return (
      personalizedQueue.find(
        (t) => !/\b(masala|parody|tribute|karaoke|8d|mashup|megamix|type\s+beat)\b/i.test(t.title)
      ) ||
      personalizedQueue[0] ||
      tracks[0]
    );
  }, [obsessedOfficialTracks, personalizedQueue, tracks, obsessedArtist?.artistName]);

  const heroArt = heroPortraitUrl || cachedObsessedPortrait || heroTrack?.coverUrl || HERO_BANNER_IMAGE;
  const heroQueue = useMemo(() => {
    if (obsessedOfficialTracks.length > 0 && heroTrack) {
      return [heroTrack, ...obsessedOfficialTracks.filter((t) => t.id !== heroTrack.id), ...personalizedQueue];
    }
    return personalizedQueue;
  }, [obsessedOfficialTracks, heroTrack, personalizedQueue]);

  const spotlightList = useMemo(() => {
    const source = chartTracks.length > 0 ? chartTracks : tracks;
    return rankTracksForUserAdaptive(source, {
      favoriteGenres: genres,
      favoriteCreators: creators,
      listeningHistory,
      likedTracks: likedTracksList,
    }).slice(0, 6);
  }, [chartTracks, tracks, genres, creators, listeningHistory, likedTracksList]);

  const filterChips = useMemo(() => {
    const items = [...creators.slice(0, 3), ...genres.slice(0, 3)];
    return Array.from(new Set(items));
  }, [creators, genres]);

  const anchorRecent = recentlyPlayed[0];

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

      {/* First-Time Listener Quick Start Card (Zero-Confusion 1-Tap Entry) */}
      {!hideStarterCard && recentlyPlayed.length === 0 && !currentTrack && heroTrack && (
        <div className="bg-[#15151E] border border-[#FF3358]/35 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-[#FF6B84]">
              {isBn ? 'প্রথমবার এসেছেন? একদম সহজ!' : 'New here? Start listening in one tap'}
            </div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              {isBn
                ? 'কোনো সেটিং ছাড়াই নিচের বাটনে চাপ দিয়ে গান চালু করুন — অথবা ১ মিনিটের গাইড দেখুন।'
                : 'Tap Play below to start an instant music mix, or open the 1-minute visual guide.'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => playTrack(heroTrack, heroQueue)}
              className="bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isBn ? 'এখনই গান চালান' : 'Play Best Mix Now'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold px-3.5 py-2.5 rounded-xl text-xs cursor-pointer"
            >
              {isBn ? 'কীভাবে চালাবো?' : 'How It Works'}
            </button>
            <button
              type="button"
              onClick={() => {
                setHideStarterCard(true);
                try {
                  localStorage.setItem('globalbeat_hide_starter_v1', '1');
                } catch {}
              }}
              aria-label="Dismiss starter guide"
              className="p-2 rounded-lg text-[#9E9EA9] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Jump Back In: Resumable Last Session Bar (Eliminates Start Friction) */}
      {resumableSession && !currentTrack && (
        <div className="bg-[#15151C] border border-[#FF3358]/30 rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 shadow-lg">
          <button
            type="button"
            onClick={resumeLastSession}
            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
          >
            <CoverArt
              src={resumableSession.track.coverUrl}
              alt={resumableSession.track.title}
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/[0.1]"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#FF6B84] flex items-center gap-1.5">
                <RotateCcw className="w-3 h-3" />
                <span>Pick up where you paused · {formatDuration(resumableSession.position)}</span>
              </div>
              <div
                data-no-translate="true"
                translate="no"
                className="text-sm font-bold text-white truncate group-hover:text-[#FF3358] transition-colors"
              >
                {resumableSession.track.title} — {resumableSession.track.artist}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resumeLastSession}
              className="bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={dismissResumeSession}
              aria-label="Dismiss resume prompt"
              className="p-2 rounded-lg text-[#9E9EA9] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Personalized Circadian Sanctuary Hero */}
      <section
        className="relative rounded-2xl overflow-hidden border border-white/[0.09] bg-[#121217]"
        style={{ backgroundImage: circadian.glowGradient }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 relative z-10">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-[#FF6B84] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span>{circadian.greetingLabel} for {user?.displayName || 'Listener'}</span>
                  {obsessedArtist && (
                    <span className="text-[#E2D9F3]">· {obsessedArtist.moodTag}</span>
                  )}
                  {genres.length > 0 && (
                    <span className="text-[#C5C5CE]">· {genres.slice(0, 2).join(' · ')}</span>
                  )}
                </div>

                {/* Daily Ritual Goal & Streak Indicator */}
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] text-[#D4D4DC] cursor-pointer"
                  title="View full Listening Report"
                >
                  <Flame className="w-3.5 h-3.5 text-[#FF3358]" />
                  <span className="font-mono tabular-nums font-semibold">
                    {todayStats.minutesToday}/{todayStats.goalMinutes}m today
                  </span>
                  {weekReport.streakDays > 0 && (
                    <span className="text-[#9E9EA9] font-mono tabular-nums">
                      · {weekReport.streakDays}d streak
                    </span>
                  )}
                </button>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold text-[#F5F4F0] leading-[1.08] tracking-tight">
                {obsessedArtist
                  ? `Your room is tuned to ${obsessedArtist.artistName}.`
                  : `Settle in, ${user?.displayName || 'Listener'}.`}
              </h1>
              <p className="text-xs sm:text-sm md:text-base text-[#A8A8B3] max-w-xl leading-relaxed">
                {obsessedArtist ? obsessedArtist.behaviorSubtitle : circadian.moodSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => playTrack(heroTrack, heroQueue)}
                className="bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl flex items-center gap-2 transition-colors text-xs sm:text-sm max-w-full cursor-pointer shadow-[0_4px_20px_rgba(255,51,88,0.28)]"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span className="truncate">
                  Play <span data-no-translate="true" translate="no">{heroTrack.title}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenMemorySearch}
                className="bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-[#F5F4F0] font-medium px-4 py-2.5 sm:py-3 rounded-xl flex items-center gap-2 transition-colors text-xs sm:text-sm whitespace-nowrap cursor-pointer"
              >
                <Brain className="w-4 h-4 text-[#FF3358]" />
                <span>Find a Song in Your Head</span>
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

          <div className="lg:col-span-5 relative h-52 sm:h-64 lg:h-auto lg:min-h-[340px] overflow-hidden">
            <CoverArt
              src={heroArt}
              alt={obsessedArtist?.artistName || heroTrack?.title || 'Personalized studio stage'}
              className="w-full h-full object-cover object-top scale-[1.03] transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-l from-transparent via-[#121217]/35 to-[#121217]" />
          </div>
        </div>
      </section>

      {/* MOOD & STATE RADIO CAPSULES (1-Tap Emotional Anchoring) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5F4F0]">
              Soundtrack Your Current Mood
            </h2>
            <p className="text-xs text-[#9E9EA9] mt-0.5">
              Tap how you feel right now for an endless, gapless stream matched to the moment
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAutoRadio}
            aria-pressed={isAutoRadioEnabled}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
              isAutoRadioEnabled
                ? 'bg-[#FF3358]/15 border-[#FF3358]/40 text-[#FF6B84]'
                : 'bg-[#131318] border-white/[0.08] text-[#9E9EA9]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Infinite Radio {isAutoRadioEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {MOOD_CAPSULES.map((capsule) => {
            const isSelected = activeMoodLabel === capsule.label;
            const isCircadianSuggested = circadian.recommendedMoodId === capsule.id;
            return (
              <button
                key={capsule.id}
                type="button"
                onClick={() => launchMoodCapsule(capsule)}
                className={`group text-left p-3.5 sm:p-4 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-[#1B1620] border-[#FF3358]/60 shadow-[0_0_20px_rgba(255,51,88,0.16)]'
                    : 'bg-[#121217] hover:bg-[#191922] border-white/[0.07]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: capsule.accentColor }}
                    />
                    <span className="font-display font-bold text-sm text-white group-hover:text-[#FF6B84] truncate">
                      {capsule.label}
                    </span>
                    {isCircadianSuggested && (
                      <span className="text-[10px] font-medium text-[#FF6B84] shrink-0">
                        · Fits this hour
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#9E9EA9] truncate">{capsule.tagline}</p>
                </div>
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#FF3358] text-white'
                      : 'bg-white/[0.05] text-[#C5C5CE] group-hover:bg-[#FF3358] group-hover:text-white'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SMART 1-TAP CONTEXT ROUTINES (Study, Drive, Bangla Adda, Sleep) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5F4F0] flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-[#FF3358]" />
              <span>{isBn ? 'সময় ও কাজ অনুযায়ী ১-ট্যাপ মোড' : 'Smart 1-Tap Daily Routines'}</span>
            </h2>
            <p className="text-xs text-[#9E9EA9] mt-0.5">
              {isBn
                ? 'এক চাপে অটোমেটিক গান, ব্যাকগ্রাউন্ড সাউন্ড এবং স্মুথ ক্রসফেড সেট হয়ে যাবে'
                : 'Auto-tunes your radio, room ambience, and seamless DJ crossfade in one tap'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsJamModalOpen(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border bg-[#15151B] hover:bg-[#1E1E28] border-white/[0.1] text-[#D4D4DC] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#FF3358]" />
            <span>
              {jamRoom
                ? `Jam · ${jamRoom.code}`
                : isBn
                ? 'বন্ধুদের সাথে একসাথে শুনুন'
                : 'Start Jam Party'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CONTEXT_ROUTINES.map((routine) => {
            const title = isBn ? routine.titleBn : routine.titleEn;
            const subtitle = isBn ? routine.subtitleBn : routine.subtitleEn;
            const isActive = activeMoodLabel === title;
            return (
              <button
                key={routine.id}
                type="button"
                onClick={() => launchContextRoutine(routine)}
                className={`group text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-[#1B1620] border-[#FF3358]/60 shadow-[0_0_20px_rgba(255,51,88,0.16)]'
                    : 'bg-[#121217] hover:bg-[#191922] border-white/[0.08]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: routine.accentColor }}
                    />
                    <span className="text-[10px] font-semibold text-[#9E9EA9] uppercase tracking-wider">
                      {routine.enableCrossfade ? 'DJ Crossfade' : 'Auto Mix'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-white group-hover:text-[#FF6B84]">
                    {title}
                  </h3>
                  <p className="text-[11px] text-[#9E9EA9] leading-relaxed">{subtitle}</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FF6B84]">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isBn ? 'এখনই চালু করুন' : 'Launch Routine'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* PERSONALIZED RECOMMENDATIONS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F4F0]">
              Handpicked for {user?.displayName || 'You'}
            </h2>
            <p className="text-xs text-[#9E9EA9] mt-0.5 tabular-nums">
              {anchorRecent
                ? `Adapting live to your recent listen (${anchorRecent.artist}) & taste`
                : handpickedBasisLabel}
              {handpickedUpdatedAt
                ? ` · Updated ${new Date(handpickedUpdatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadPersonalizedRecommendations(user, { force: true })}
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
              Curating your room from {creators.slice(0, 2).join(', ') || 'global catalogs'}...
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
      {(creators.length > 0 || obsessedArtist) && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Voices You Follow</h2>
              <p className="text-xs text-[#9E9EA9] mt-0.5">
                Tap any artist to step into their complete catalog
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsTasteModalOpen(true)}
              className="text-xs font-semibold text-[#C5C5CE] hover:text-white whitespace-nowrap cursor-pointer"
            >
              Manage artists
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from(
              new Set([
                ...(obsessedArtist ? [obsessedArtist.artistName] : []),
                ...creators,
              ])
            ).map((creator) => (
              <button
                key={creator}
                type="button"
                onClick={() => handleCreatorExplore(creator)}
                className="group text-left bg-[#121217] hover:bg-[#191922] border border-white/[0.07] rounded-xl p-3 transition-colors flex items-center gap-3 cursor-pointer"
              >
                <ArtistPortrait
                  artistName={creator}
                  className="w-10 h-10 rounded-lg object-cover object-top shrink-0"
                  fallbackTextClassName="text-xs"
                />
                <div className="min-w-0">
                  <div
                    data-no-translate="true"
                    translate="no"
                    className="text-xs font-semibold text-white group-hover:text-[#FF3358] truncate"
                  >
                    {creator}
                  </div>
                  <div className="text-[10px] text-[#8E8E9B] truncate">Open catalog</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Recently Heard</h2>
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
                <div
                  data-no-translate="true"
                  translate="no"
                  className="font-semibold text-sm text-[#F5F4F0] truncate"
                >
                  {track.title}
                </div>
                <div
                  data-no-translate="true"
                  translate="no"
                  className="text-xs text-[#9E9EA9] truncate mt-0.5"
                >
                  {track.artist}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Compact Weekly Listening Report Card */}
      <WeeklyReportCard compact />

      {/* Live Global Trending (Taste-Ranked) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F4F0]">World Pulse Right Now</h2>
            <p className="text-xs text-[#9E9EA9] mt-0.5 tabular-nums">
              {chartsSourceLabel}
              {chartsUpdatedAt
                ? ` · Updated ${new Date(chartsUpdatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
            </p>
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
        <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Collections Worth Keeping</h2>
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

      {/* The Brand Philosophy */}
      <section
        aria-labelledby="brand-philosophy-heading"
        className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121217] p-6 sm:p-8 lg:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#FF3358]/10 blur-3xl"
        />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#FF6B84] uppercase">
              MUSIC • DISCOVERY • EXPERIENCE
            </p>
            <div className="space-y-1">
              <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                ZUNELORA
              </div>
              <p className="text-sm sm:text-base font-medium text-[#D4D4DC]">
                Beyond the Sound.
              </p>
            </div>
            <div className="w-12 h-px bg-white/[0.16]" />
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[#9E9EA9] uppercase">
              PREMIUM GLOBAL MUSIC EXPERIENCE
            </p>
            <p className="font-display text-lg sm:text-xl font-bold text-[#F5F4F0] leading-snug [text-wrap:balance]">
              More than a place to listen. A place to feel.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-4 lg:pl-8 lg:border-l lg:border-white/[0.08]">
            <h2
              id="brand-philosophy-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#F5F4F0] tracking-tight"
            >
              The Brand Philosophy
            </h2>
            <div className="space-y-3.5 text-sm sm:text-[15px] text-[#C5C5CE] leading-relaxed max-w-2xl">
              <p>
                Music is more than something we hear. It is something we feel, remember, and carry with us.
              </p>
              <p>
                ZUNELORA was imagined around one simple belief: every sound has the power to create a feeling, every melody has a story, and every listener has a world of their own.
              </p>
              <p>
                We bring music, discovery, and people together in one beautiful experience.
              </p>
            </div>
            <p className="pt-4 border-t border-white/[0.08] font-display text-base sm:text-lg font-bold text-white tracking-tight">
              Not just music. A world beyond sound.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
