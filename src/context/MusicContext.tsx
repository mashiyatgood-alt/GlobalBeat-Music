import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import Hls from 'hls.js';
import { Track, Playlist, Comment, User, EQPreset, SignUpPayload, ExpressionMatch, ArtistProfile } from '../types';
import { INITIAL_TRACKS, INITIAL_PLAYLISTS, INITIAL_COMMENTS, DEFAULT_USER_AVATAR } from '../data/mockMusic';
import { MUSIC_CATEGORIES } from '../data/tasteCatalog';
import {
  getNextTrackIndex,
  prefersFullStreamEngine,
  buildRecommendationQueries,
  rankTracksForUser,
} from '../utils/musicLogic';
import {
  OfflineTrackMeta,
  OfflineStorageSummary,
  saveOfflineTrack,
  getAllOfflineMeta,
  getOfflineTrackAudioUrl,
  deleteOfflineTrack,
  clearAllOfflineTracks,
  getOfflineStorageSummary,
} from '../utils/offlineVault';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface VideoViewportRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface StoredAccount {
  id: string;
  email: string;
  password: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  favoriteGenres: string[];
  favoriteCreators: string[];
}

interface MusicContextType {
  user: User | null;
  signIn: (email: string, password: string) => { ok: boolean; error?: string };
  signUp: (payload: SignUpPayload) => { ok: boolean; error?: string };
  logout: () => void;
  updateProfile: (updated: Partial<User>) => void;
  updateTastePreferences: (favoriteGenres: string[], favoriteCreators: string[]) => Promise<void>;

  tracks: Track[];
  recommendedTracks: Track[];
  isLoadingRecommendations: boolean;
  loadPersonalizedRecommendations: (targetUser?: User | null) => Promise<void>;

  globalSearchResults: Track[];
  isSearchingGlobal: boolean;
  searchError: string | null;
  searchGlobalMusic: (query: string, source?: string) => Promise<void>;

  expressionResults: ExpressionMatch[];
  isSearchingExpression: boolean;
  expressionError: string | null;
  searchByExpression: (description: string, cues: string[]) => Promise<void>;

  chartTracks: Track[];
  isLoadingCharts: boolean;
  loadGlobalCharts: (country?: string) => Promise<void>;

  recentlyPlayed: Track[];
  playlists: Playlist[];
  comments: Comment[];

  currentTrack: Track | null;
  isPlaying: boolean;
  isResolvingStream: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isShuffle: boolean;
  isRepeat: boolean;
  queue: Track[];
  eqPreset: EQPreset;
  setEqPreset: (preset: EQPreset) => void;
  eqBands: { subBass: number; bass: number; mid: number; treble: number; brilliance: number; };
  setEqBand: (band: 'subBass' | 'bass' | 'mid' | 'treble' | 'brilliance', val: number) => void;
  isSpatialAudio: boolean;
  toggleSpatialAudio: () => void;
  isVolumeNormalized: boolean;
  toggleVolumeNormalization: () => void;
  sleepTimerMinutes: number | null;
  setSleepTimer: (mins: number | null) => void;

  playbackMode: 'audio' | 'video';
  switchToAudioMode: () => Promise<void>;
  switchToVideoMode: (track?: Track) => Promise<void>;
  videoBlockedNotice: string | null;

  isCinemaOpen: boolean;
  setIsCinemaOpen: (open: boolean) => void;
  activeYoutubeId: string | null;
  videoViewportRect: VideoViewportRect | null;
  setVideoViewportRect: (rect: VideoViewportRect | null) => void;

  playTrack: (track: Track, queueList?: Track[]) => void;
  togglePlay: () => void;
  seekTo: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  playNext: () => void;
  playPrev: () => void;

  toggleLikeTrack: (track: Track | string) => void;
  hypeTrack: (track: Track | string) => void;
  addComment: (trackId: string, content: string) => void;
  createPlaylist: (title: string, description: string, coverUrl: string) => void;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  fetchLyricsForTrack: (track: Track) => Promise<string>;

  generateAIDJPlaylist: (prompt: string, mood: string) => Promise<void>;
  isGeneratingAI: boolean;
  aiError: string | null;

  activeTab: string;
  setActiveTab: (tab: string) => void;
  searchQueryInput: string;
  setSearchQueryInput: (q: string) => void;
  searchInitialMode: 'title' | 'memory';
  setSearchInitialMode: (m: 'title' | 'memory') => void;
  selectedTrackDetail: Track | null;
  setSelectedTrackDetail: (track: Track | null) => void;
  selectedPlaylistDetail: Playlist | null;
  setSelectedPlaylistDetail: (pl: Playlist | null) => void;

  offlineRecords: OfflineTrackMeta[];
  downloadingTrackIds: Record<string, number>;
  offlineStorageSummary: OfflineStorageSummary;
  offlineError: string | null;
  clearOfflineError: () => void;
  isTrackSavedOffline: (trackId: string) => boolean;
  downloadTrackForOffline: (track: Track) => Promise<void>;
  downloadTrackToDevice: (track: Track) => Promise<void>;
  removeOfflineTrack: (trackId: string) => Promise<void>;
  clearOfflineVault: () => Promise<void>;

  sharingTrack: Track | null;
  openShareModal: (track: Track) => void;
  closeShareModal: () => void;

  artistProfiles: Record<string, ArtistProfile>;
  followedArtistIds: string[];
  selectedArtistId: string | null;
  setSelectedArtistId: (id: string | null) => void;
  toggleFollowArtist: (artistId: string) => void;
  getOrCreateArtistProfile: (artistName: string) => ArtistProfile;
}

const MusicContext = createContext<MusicContextType | undefined>(undefined);

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return {
        id: 'u-demo',
        username: 'beatmaster',
        displayName: 'Alex River',
        email: 'demo@globalbeat.com',
        avatarUrl: DEFAULT_USER_AVATAR,
        bio: 'Exploring global soundscapes on GlobalBeat.',
        favoriteGenres: ['Lo-Fi & Night Chill', 'Electronic & Synthwave'],
        favoriteCreators: ['Nori & Tape', 'Kaelen Vey', 'Artcell'],
        isVerified: true,
      };
    }
    const saved = localStorage.getItem('globalbeat_user_v2');
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return {
      ...parsed,
      favoriteGenres: Array.isArray(parsed.favoriteGenres) ? parsed.favoriteGenres : [],
      favoriteCreators: Array.isArray(parsed.favoriteCreators) ? parsed.favoriteCreators : [],
    };
  });

  const [tracks, setTracks] = useState<Track[]>(() => {
    const saved = localStorage.getItem('globalbeat_tracks_v2');
    return saved ? JSON.parse(saved) : INITIAL_TRACKS;
  });

  const [recommendedTracks, setRecommendedTracks] = useState<Track[]>(() => {
    try {
      const savedUser = localStorage.getItem('globalbeat_user_v2');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        const cached = localStorage.getItem(`globalbeat_recs_${parsedUser.id}`);
        if (cached) return JSON.parse(cached);
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);

  const [globalSearchResults, setGlobalSearchResults] = useState<Track[]>([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchQueryInput, setSearchQueryInput] = useState('');
  const [searchInitialMode, setSearchInitialMode] = useState<'title' | 'memory'>('title');

  const [expressionResults, setExpressionResults] = useState<ExpressionMatch[]>([]);
  const [isSearchingExpression, setIsSearchingExpression] = useState(false);
  const [expressionError, setExpressionError] = useState<string | null>(null);

  const [chartTracks, setChartTracks] = useState<Track[]>([]);
  const [isLoadingCharts, setIsLoadingCharts] = useState(false);

  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>(() => {
    const saved = localStorage.getItem('globalbeat_recent_v2');
    return saved ? JSON.parse(saved) : [];
  });

  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    const saved = localStorage.getItem('globalbeat_playlists_v2');
    return saved ? JSON.parse(saved) : INITIAL_PLAYLISTS;
  });

  const [comments, setComments] = useState<Comment[]>(() => {
    const saved = localStorage.getItem('globalbeat_comments_v2');
    return saved ? JSON.parse(saved) : INITIAL_COMMENTS;
  });

  const [artistProfiles, setArtistProfiles] = useState<Record<string, ArtistProfile>>(() => {
    const saved = localStorage.getItem('globalbeat_artist_profiles_v2');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return {
      'Kaelen Vey': {
        id: 'Kaelen Vey',
        name: 'Kaelen Vey',
        genre: 'Electronic',
        avatarUrl: '/src/assets/images/cover_midnight_vinyl_1796479487604.jpg',
        bannerUrl: '/src/assets/images/hero_concert_stage_1796479486847.jpg',
        bio: 'Pioneering obsidian synthwave and nocturnal electronic architecture.',
        followersCount: 24500,
        monthlyListeners: 182000,
        isVerified: true,
        topSongIds: ['track-1'],
      },
      'Nori & Tape': {
        id: 'Nori & Tape',
        name: 'Nori & Tape',
        genre: 'Lo-Fi',
        avatarUrl: '/src/assets/images/cover_lofi_rain_1796479488137.jpg',
        bannerUrl: '/src/assets/images/hero_concert_stage_1796479486847.jpg',
        bio: 'Analog cassette tape recordings captured live in Ginza coffee bars.',
        followersCount: 38900,
        monthlyListeners: 310000,
        isVerified: true,
        topSongIds: ['track-2'],
      },
    };
  });

  const [followedArtistIds, setFollowedArtistIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('globalbeat_followed_artists_v2');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return ['Kaelen Vey', 'Nori & Tape'];
  });

  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);

  const getOrCreateArtistProfile = (artistName: string): ArtistProfile => {
    const key = artistName.trim();
    if (artistProfiles[key]) return artistProfiles[key];
    if (artistProfiles[artistName]) return artistProfiles[artistName];

    const newProfile: ArtistProfile = {
      id: key,
      name: key,
      genre: 'Independent Creator',
      avatarUrl: DEFAULT_USER_AVATAR,
      bannerUrl: '/src/assets/images/hero_concert_stage_1796479486847.jpg',
      bio: `Dynamic independent creator and recording artist on GlobalBeat.`,
      followersCount: 1250,
      monthlyListeners: 8400,
      isVerified: true,
      topSongIds: [],
    };

    setArtistProfiles((prev) => {
      const next = { ...prev, [key]: newProfile };
      localStorage.setItem('globalbeat_artist_profiles_v2', JSON.stringify(next));
      return next;
    });
    return newProfile;
  };

  const toggleFollowArtist = (artistId: string) => {
    getOrCreateArtistProfile(artistId);
    setFollowedArtistIds((prev) => {
      const isFollowing = prev.includes(artistId);
      const next = isFollowing ? prev.filter((id) => id !== artistId) : [...prev, artistId];
      localStorage.setItem('globalbeat_followed_artists_v2', JSON.stringify(next));

      setArtistProfiles((ap) => {
        const target = ap[artistId];
        if (!target) return ap;
        const updated = {
          ...ap,
          [artistId]: {
            ...target,
            followersCount: isFollowing ? Math.max(0, target.followersCount - 1) : target.followersCount + 1,
          },
        };
        localStorage.setItem('globalbeat_artist_profiles_v2', JSON.stringify(updated));
        return updated;
      });

      return next;
    });
  };

  const [sharingTrack, setSharingTrack] = useState<Track | null>(null);
  const openShareModal = (track: Track) => setSharingTrack(track);
  const closeShareModal = () => setSharingTrack(null);

  // Deep linking URL query check on startup
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const trackParam = params.get('track');
      if (trackParam) {
        setTimeout(() => {
          const found = tracks.find((t) => t.id === trackParam);
          if (found) {
            playTrack(found);
            setSelectedTrackDetail(found);
            setActiveTab('track-detail');
          }
        }, 900);
      }
    } catch {
      // ignore
    }
  }, []);

  const [activeTab, setActiveTab] = useState<string>('home');
  const [selectedTrackDetail, setSelectedTrackDetail] = useState<Track | null>(null);
  const [selectedPlaylistDetail, setSelectedPlaylistDetail] = useState<Playlist | null>(null);

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isResolvingStream, setIsResolvingStream] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [isRepeat, setIsRepeat] = useState<boolean>(false);
  const [queue, setQueue] = useState<Track[]>(INITIAL_TRACKS);
  const [eqPreset, setEqPreset] = useState<EQPreset>('flat');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const pannerNodeRef = useRef<StereoPannerNode | null>(null);

  const [eqBands, setEqBands] = useState({
    subBass: 0,
    bass: 0,
    mid: 0,
    treble: 0,
    brilliance: 0,
  });
  const [isSpatialAudio, setIsSpatialAudio] = useState(false);
  const [isVolumeNormalized, setIsVolumeNormalized] = useState(false);

  useEffect(() => {
    if (!audioRef.current) return;
    const audio = audioRef.current;

    const initAudioGraph = () => {
      if (audioCtxRef.current) {
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }
        return;
      }
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        audioCtxRef.current = ctx;

        const source = ctx.createMediaElementSource(audio);
        sourceNodeRef.current = source;

        const f1 = ctx.createBiquadFilter();
        f1.type = 'lowshelf';
        f1.frequency.value = 60;

        const f2 = ctx.createBiquadFilter();
        f2.type = 'peaking';
        f2.frequency.value = 250;
        f2.Q.value = 1.0;

        const f3 = ctx.createBiquadFilter();
        f3.type = 'peaking';
        f3.frequency.value = 1000;
        f3.Q.value = 1.0;

        const f4 = ctx.createBiquadFilter();
        f4.type = 'peaking';
        f4.frequency.value = 4000;
        f4.Q.value = 1.0;

        const f5 = ctx.createBiquadFilter();
        f5.type = 'highshelf';
        f5.frequency.value = 12000;

        filtersRef.current = [f1, f2, f3, f4, f5];

        let lastNode: AudioNode = source;
        for (const f of filtersRef.current) {
          lastNode.connect(f);
          lastNode = f;
        }

        if (ctx.createStereoPanner) {
          const panner = ctx.createStereoPanner();
          panner.pan.value = 0;
          pannerNodeRef.current = panner;
          lastNode.connect(panner);
          lastNode = panner;
        }

        lastNode.connect(ctx.destination);
      } catch (err) {
        console.error('Web Audio API init error:', err);
      }
    };

    const handlePlay = () => {
      initAudioGraph();
    };

    audio.addEventListener('play', handlePlay);
    return () => {
      audio.removeEventListener('play', handlePlay);
    };
  }, []);

  useEffect(() => {
    const filters = filtersRef.current;
    if (filters.length === 5) {
      filters[0].gain.value = eqBands.subBass;
      filters[1].gain.value = eqBands.bass;
      filters[2].gain.value = eqBands.mid;
      filters[3].gain.value = eqBands.treble;
      filters[4].gain.value = eqBands.brilliance;
    }
  }, [eqBands]);

  const handleSetEqPreset = (preset: EQPreset) => {
    setEqPreset(preset);
    switch (preset) {
      case 'bass':
        setEqBands({ subBass: 8, bass: 6, mid: -1, treble: 2, brilliance: 3 });
        break;
      case 'vocal':
        setEqBands({ subBass: -2, bass: -1, mid: 6, treble: 4, brilliance: 2 });
        break;
      case 'electronic':
        setEqBands({ subBass: 7, bass: 5, mid: -2, treble: 5, brilliance: 6 });
        break;
      case 'latenight':
        setEqBands({ subBass: 4, bass: 3, mid: 0, treble: -2, brilliance: -4 });
        break;
      case 'flat':
      default:
        setEqBands({ subBass: 0, bass: 0, mid: 0, treble: 0, brilliance: 0 });
        break;
    }
  };

  const setEqBand = (band: 'subBass' | 'bass' | 'mid' | 'treble' | 'brilliance', val: number) => {
    setEqPreset('flat');
    setEqBands((prev) => ({ ...prev, [band]: val }));
  };

  const toggleSpatialAudio = () => {
    setIsSpatialAudio((prev) => {
      const next = !prev;
      if (pannerNodeRef.current) {
        pannerNodeRef.current.pan.value = next ? 0.35 : 0;
      }
      return next;
    });
  };

  const toggleVolumeNormalization = () => {
    setIsVolumeNormalized((prev) => !prev);
  };

  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);

  const [playbackMode, setPlaybackMode] = useState<'audio' | 'video'>('audio');
  const [videoBlockedNotice, setVideoBlockedNotice] = useState<string | null>(null);
  const [isCinemaOpen, setIsCinemaOpen] = useState(false);
  const [activeYoutubeId, setActiveYoutubeId] = useState<string | null>(null);
  const [videoViewportRect, setVideoViewportRect] = useState<VideoViewportRect | null>(null);

  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [offlineRecords, setOfflineRecords] = useState<OfflineTrackMeta[]>([]);
  const [downloadingTrackIds, setDownloadingTrackIds] = useState<Record<string, number>>({});
  const [offlineStorageSummary, setOfflineStorageSummary] = useState<OfflineStorageSummary>({
    trackBytes: 0,
    usedBytes: 0,
    quotaBytes: null,
    count: 0,
  });
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytReadyRef = useRef<boolean>(false);
  const pendingYtLoadRef = useRef<{ videoId: string; startSeconds: number } | null>(null);
  const engineModeRef = useRef<'html5' | 'youtube'>('html5');
  const playbackModeRef = useRef<'audio' | 'video'>('audio');
  const currentTrackRef = useRef<Track | null>(null);
  const isRepeatRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(0.8);
  const sleepTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ytWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playRequestSeqRef = useRef<number>(0);
  const rescueWithAudioRef = useRef<() => void>(() => {});

  currentTrackRef.current = currentTrack;
  isRepeatRef.current = isRepeat;
  volumeRef.current = volume;
  playbackModeRef.current = playbackMode;

  const upsertKnownTrack = (track: Track): Track => {
    let resolved = track;
    setTracks((prev) => {
      const idx = prev.findIndex((t) => t.id === track.id);
      if (idx >= 0) {
        resolved = prev[idx];
        return prev;
      }
      return [track, ...prev];
    });
    return resolved;
  };

  const playNextRef = useRef<() => void>(() => {});

  const destroyHls = () => {
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // ignore
      }
      hlsRef.current = null;
    }
  };

  const clearYtWatchdog = () => {
    if (ytWatchdogRef.current) {
      clearTimeout(ytWatchdogRef.current);
      ytWatchdogRef.current = null;
    }
  };

  const refreshOfflineVault = async () => {
    const records = await getAllOfflineMeta();
    setOfflineRecords(records);
    const summary = await getOfflineStorageSummary(records);
    setOfflineStorageSummary(summary);
  };

  useEffect(() => {
    refreshOfflineVault();
  }, []);

  // Initialize HTML5 Audio Element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'metadata';
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      if (engineModeRef.current === 'html5') {
        setCurrentTime(audio.currentTime || 0);
      }
    };
    const handleLoadedMetadata = () => {
      if (engineModeRef.current === 'html5' && Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handlePlaying = () => {
      if (engineModeRef.current === 'html5') {
        setIsPlaying(true);
      }
    };
    const handlePause = () => {
      if (engineModeRef.current === 'html5') {
        setIsPlaying(false);
      }
    };
    const handleEnded = () => {
      if (engineModeRef.current !== 'html5') return;
      if (isRepeatRef.current) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        playNextRef.current();
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      destroyHls();
      clearYtWatchdog();
    };
  }, []);

  // Initialize YouTube IFrame Player API for Video Mode (and rare audio fallback)
  useEffect(() => {
    const createYTPlayer = () => {
      if (ytPlayerRef.current || !window.YT?.Player) return;
      const hostEl = document.getElementById('globalbeat-yt-embed');
      if (!hostEl) return;

      ytPlayerRef.current = new window.YT.Player('globalbeat-yt-embed', {
        host: 'https://www.youtube-nocookie.com',
        height: '100%',
        width: '100%',
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        events: {
          onReady: (event: any) => {
            ytReadyRef.current = true;
            event.target.setVolume(Math.round(volumeRef.current * 100));
            if (pendingYtLoadRef.current) {
              const { videoId, startSeconds } = pendingYtLoadRef.current;
              pendingYtLoadRef.current = null;
              event.target.loadVideoById({ videoId, startSeconds });
            }
          },
          onStateChange: (event: any) => {
            if (engineModeRef.current !== 'youtube') return;
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;
            if (event.data === YTState.PLAYING) {
              clearYtWatchdog();
              setVideoBlockedNotice(null);
              setIsPlaying(true);
              const d = event.target.getDuration?.() || 0;
              if (d > 0) setDuration(d);
            } else if (event.data === YTState.BUFFERING) {
              clearYtWatchdog();
              setVideoBlockedNotice(null);
            } else if (event.data === YTState.PAUSED) {
              setIsPlaying(false);
            } else if (event.data === YTState.ENDED) {
              if (isRepeatRef.current) {
                event.target.seekTo(0, true);
                event.target.playVideo();
              } else {
                playNextRef.current();
              }
            }
          },
          onError: () => {
            clearYtWatchdog();
            if (engineModeRef.current !== 'youtube') return;
            setVideoBlockedNotice(
              'Playback on other websites has been disabled by the video owner. Playing in Lossless Studio Audio mode.'
            );
            rescueWithAudioRef.current();
          },
        },
      });
    };

    if (window.YT?.Player) {
      createYTPlayer();
    } else {
      window.onYouTubeIframeAPIReady = () => {
        createYTPlayer();
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.body.appendChild(tag);
      }
    }

    const timer = setInterval(() => {
      if (engineModeRef.current === 'youtube' && ytReadyRef.current && ytPlayerRef.current) {
        try {
          const t = ytPlayerRef.current.getCurrentTime?.() || 0;
          const d = ytPlayerRef.current.getDuration?.() || 0;
          setCurrentTime(t);
          if (d > 0) setDuration(d);
        } catch {
          // ignore transient YT read error
        }
      }
    }, 300);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (ytReadyRef.current && ytPlayerRef.current?.setVolume) {
      try {
        ytPlayerRef.current.setVolume(Math.round(volume * 100));
      } catch {
        // ignore
      }
    }
  }, [volume]);

  useEffect(() => {
    localStorage.setItem('globalbeat_tracks_v2', JSON.stringify(tracks.slice(0, 60)));
  }, [tracks]);

  useEffect(() => {
    localStorage.setItem('globalbeat_playlists_v2', JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem('globalbeat_comments_v2', JSON.stringify(comments));
  }, [comments]);

  useEffect(() => {
    localStorage.setItem('globalbeat_recent_v2', JSON.stringify(recentlyPlayed.slice(0, 20)));
  }, [recentlyPlayed]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('globalbeat_user_v2', JSON.stringify(user));
    } else {
      localStorage.removeItem('globalbeat_user_v2');
    }
  }, [user]);

  const setSleepTimer = (mins: number | null) => {
    if (sleepTimeoutRef.current) {
      clearTimeout(sleepTimeoutRef.current);
      sleepTimeoutRef.current = null;
    }
    setSleepTimerMinutes(mins);
    if (mins && mins > 0) {
      sleepTimeoutRef.current = setTimeout(() => {
        if (audioRef.current) audioRef.current.pause();
        if (ytReadyRef.current && ytPlayerRef.current?.pauseVideo) {
          ytPlayerRef.current.pauseVideo();
        }
        setIsPlaying(false);
        setSleepTimerMinutes(null);
      }, mins * 60 * 1000);
    }
  };

  const readAccountsRegistry = (): StoredAccount[] => {
    try {
      const raw = localStorage.getItem('globalbeat_accounts_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const writeAccountsRegistry = (accounts: StoredAccount[]) => {
    localStorage.setItem('globalbeat_accounts_v1', JSON.stringify(accounts));
  };

  const categoryQueryLookup: Record<string, string> = Object.fromEntries(
    MUSIC_CATEGORIES.map((c) => [c.label, c.searchQuery])
  );

  const loadPersonalizedRecommendations = async (targetUser: User | null = user) => {
    if (!targetUser) return;
    setIsLoadingRecommendations(true);
    try {
      const queries = buildRecommendationQueries(
        targetUser.favoriteGenres || [],
        targetUser.favoriteCreators || [],
        categoryQueryLookup
      );
      const res = await fetch(
        `/api/music/for-you?queries=${encodeURIComponent(queries.join('||'))}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.tracks)) {
        const ranked = rankTracksForUser(
          data.tracks,
          targetUser.favoriteGenres || [],
          targetUser.favoriteCreators || []
        );
        setRecommendedTracks(ranked);
        try {
          localStorage.setItem(`globalbeat_recs_${targetUser.id}`, JSON.stringify(ranked));
        } catch {
          // ignore storage quota errors
        }
      }
    } catch {
      // keep existing or studio fallback
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  useEffect(() => {
    if (user && recommendedTracks.length === 0) {
      loadPersonalizedRecommendations(user);
    }
  }, [user?.id]);

  const signUp = (payload: SignUpPayload): { ok: boolean; error?: string } => {
    const emailLower = payload.email.trim().toLowerCase();
    const accounts = readAccountsRegistry();
    if (accounts.some((a) => a.email.toLowerCase() === emailLower)) {
      return { ok: false, error: 'An account with this email already exists. Please Sign In instead.' };
    }

    const newAccount: StoredAccount = {
      id: `u-${Date.now()}`,
      email: emailLower,
      password: payload.password,
      username: payload.username.trim().replace(/^@/, ''),
      displayName: payload.displayName.trim(),
      avatarUrl: DEFAULT_USER_AVATAR,
      bio: `Listener tuned into ${payload.favoriteGenres.slice(0, 3).join(', ') || 'global soundscapes'}.`,
      favoriteGenres: payload.favoriteGenres,
      favoriteCreators: payload.favoriteCreators,
    };

    writeAccountsRegistry([newAccount, ...accounts]);

    const loggedUser: User = {
      id: newAccount.id,
      username: newAccount.username,
      displayName: newAccount.displayName,
      email: newAccount.email,
      avatarUrl: newAccount.avatarUrl,
      bio: newAccount.bio,
      favoriteGenres: newAccount.favoriteGenres,
      favoriteCreators: newAccount.favoriteCreators,
      isVerified: true,
    };

    setRecommendedTracks([]);
    setActiveTab('home');
    setUser(loggedUser);
    loadPersonalizedRecommendations(loggedUser);
    return { ok: true };
  };

  const signIn = (email: string, password: string): { ok: boolean; error?: string } => {
    const emailLower = email.trim().toLowerCase();
    if (!emailLower || !password) {
      return { ok: false, error: 'Please enter both your email and password.' };
    }
    const accounts = readAccountsRegistry();
    const match = accounts.find((a) => a.email.toLowerCase() === emailLower);
    if (!match) {
      return {
        ok: false,
        error: 'No account found for this email. Switch to Create Account to personalize your feed.',
      };
    }
    if (match.password !== password) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }

    const loggedUser: User = {
      id: match.id,
      username: match.username,
      displayName: match.displayName,
      email: match.email,
      avatarUrl: match.avatarUrl,
      bio: match.bio,
      favoriteGenres: match.favoriteGenres || [],
      favoriteCreators: match.favoriteCreators || [],
      isVerified: true,
    };

    let cachedRecs: Track[] = [];
    try {
      const raw = localStorage.getItem(`globalbeat_recs_${loggedUser.id}`);
      if (raw) cachedRecs = JSON.parse(raw);
    } catch {
      cachedRecs = [];
    }
    setRecommendedTracks(cachedRecs);
    setActiveTab('home');
    setUser(loggedUser);
    loadPersonalizedRecommendations(loggedUser);
    return { ok: true };
  };

  const logout = () => {
    setUser(null);
    setRecommendedTracks([]);
    destroyHls();
    clearYtWatchdog();
    if (audioRef.current) audioRef.current.pause();
    if (ytReadyRef.current && ytPlayerRef.current?.stopVideo) {
      try {
        ytPlayerRef.current.stopVideo();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
    setCurrentTrack(null);
    setIsCinemaOpen(false);
    setActiveYoutubeId(null);
    setPlaybackMode('audio');
    setVideoBlockedNotice(null);
  };

  const updateProfile = (updated: Partial<User>) => {
    if (!user) return;
    const nextUser = { ...user, ...updated };
    setUser(nextUser);
    const accounts = readAccountsRegistry();
    writeAccountsRegistry(
      accounts.map((a) =>
        a.id === user.id
          ? {
              ...a,
              displayName: nextUser.displayName,
              username: nextUser.username,
              avatarUrl: nextUser.avatarUrl,
              bio: nextUser.bio,
              favoriteGenres: nextUser.favoriteGenres,
              favoriteCreators: nextUser.favoriteCreators,
            }
          : a
      )
    );
  };

  const updateTastePreferences = async (favoriteGenres: string[], favoriteCreators: string[]) => {
    if (!user) return;
    const nextUser: User = { ...user, favoriteGenres, favoriteCreators };
    updateProfile({ favoriteGenres, favoriteCreators });
    await loadPersonalizedRecommendations(nextUser);
  };

  const resolveFullAudioForTrack = async (track: Track): Promise<Partial<Track> | null> => {
    try {
      const res = await fetch(
        `/api/music/full-audio?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(
          track.artist
        )}&q=${encodeURIComponent(`${track.artist} ${track.title}`)}`
      );
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.audioUrl) {
        return {
          audioUrl: data.audioUrl,
          durationSeconds: data.durationSeconds || track.durationSeconds,
          duration: data.duration || track.duration,
          isFullTrack: true,
        };
      }
      return null;
    } catch {
      return null;
    }
  };

  const resolveYoutubeIdForTrack = async (track: Track): Promise<string | null> => {
    if (track.youtubeId) return track.youtubeId;
    try {
      const res = await fetch(
        `/api/music/youtube?q=${encodeURIComponent(`${track.artist} ${track.title}`)}`
      );
      const data = await res.json();
      if (res.ok && data.videoId) {
        return data.videoId as string;
      }
      return null;
    } catch {
      return null;
    }
  };

  const loadIntoHtml5Audio = (url: string, startSeconds = 0) => {
    if (ytReadyRef.current && ytPlayerRef.current?.pauseVideo) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }
    clearYtWatchdog();
    engineModeRef.current = 'html5';

    const audio = audioRef.current;
    if (!audio || !url) return;

    destroyHls();

    if (url.includes('.m3u8') && Hls.isSupported()) {
      const hls = new Hls({
        startPosition: startSeconds > 0 ? startSeconds : -1,
      });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(audio);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (startSeconds > 0) {
          audio.currentTime = startSeconds;
        }
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setIsPlaying(false);
        }
      });
    } else {
      audio.src = url;
      const attemptPlay = () => {
        if (startSeconds > 0) {
          try {
            audio.currentTime = startSeconds;
          } catch {
            // ignore before metadata
          }
        }
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      };
      if (startSeconds > 0) {
        const onMeta = () => {
          audio.removeEventListener('loadedmetadata', onMeta);
          audio.currentTime = startSeconds;
        };
        audio.addEventListener('loadedmetadata', onMeta);
      }
      attemptPlay();
    }
  };

  rescueWithAudioRef.current = async () => {
    const target = currentTrackRef.current;
    if (!target) return;
    if (target.audioUrl && target.audioUrl !== '') {
      loadIntoHtml5Audio(target.audioUrl, audioRef.current?.currentTime || currentTime || 0);
    } else {
      const fullPatch = await resolveFullAudioForTrack(target);
      if (fullPatch?.audioUrl) {
        mergeTrackMetadata(target.id, fullPatch);
        loadIntoHtml5Audio(fullPatch.audioUrl, audioRef.current?.currentTime || currentTime || 0);
      }
    }
  };

  const loadIntoYouTubeEngine = (videoId: string, startSeconds = 0) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    engineModeRef.current = 'youtube';
    setActiveYoutubeId(videoId);
    setVideoBlockedNotice(null);
    clearYtWatchdog();

    // Watchdog: if YouTube player hits bot-check or embed block, rescue with audio
    ytWatchdogRef.current = setTimeout(() => {
      if (engineModeRef.current !== 'youtube' || playbackModeRef.current !== 'video') return;
      try {
        const state = ytPlayerRef.current?.getPlayerState?.();
        const t = ytPlayerRef.current?.getCurrentTime?.() || 0;
        if (state !== 1 && state !== 3 && t < 0.5) {
          setVideoBlockedNotice(
            'Playback on other websites has been disabled by the video owner. Playing in Lossless Studio Audio mode.'
          );
          rescueWithAudioRef.current();
        }
      } catch {
        // ignore
      }
    }, 4500);

    if (ytReadyRef.current && ytPlayerRef.current?.loadVideoById) {
      try {
        ytPlayerRef.current.loadVideoById({ videoId, startSeconds });
        setIsPlaying(true);
      } catch {
        pendingYtLoadRef.current = { videoId, startSeconds };
      }
    } else {
      pendingYtLoadRef.current = { videoId, startSeconds };
    }
  };

  const mergeTrackMetadata = (trackId: string, patch: Partial<Track>) => {
    setCurrentTrack((prev) => (prev?.id === trackId ? { ...prev, ...patch } : prev));
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
    setGlobalSearchResults((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
    setChartTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
  };

  const playTrack = async (track: Track, queueList?: Track[]) => {
    if (!user) return;
    const seq = ++playRequestSeqRef.current;
    upsertKnownTrack(track);
    if (queueList && queueList.length > 0) {
      setQueue(queueList);
    }
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(track.durationSeconds || 0);
    setActiveYoutubeId(track.youtubeId || null);
    setOfflineError(null);
    setRecentlyPlayed((prev) => [track, ...prev.filter((t) => t.id !== track.id)].slice(0, 15));

    // OFFLINE-FIRST CHECK: Play directly from local IndexedDB Vault if downloaded!
    const offlineAudioUrl = await getOfflineTrackAudioUrl(track.id);
    if (seq !== playRequestSeqRef.current) return;
    if (offlineAudioUrl && (playbackModeRef.current === 'audio' || !navigator.onLine)) {
      if (playbackModeRef.current !== 'audio') {
        setPlaybackMode('audio');
        playbackModeRef.current = 'audio';
      }
      loadIntoHtml5Audio(offlineAudioUrl, 0);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsPlaying(false);
      setOfflineError('You are offline. Download tracks while online to play them offline.');
      return;
    }

    // VIDEO MODE: play via YouTube IFrame Stage
    if (playbackModeRef.current === 'video') {
      setIsResolvingStream(true);
      const ytId = await resolveYoutubeIdForTrack(track);
      if (seq !== playRequestSeqRef.current) return;
      setIsResolvingStream(false);
      if (ytId) {
        if (!track.youtubeId) mergeTrackMetadata(track.id, { youtubeId: ytId });
        loadIntoYouTubeEngine(ytId, 0);
        return;
      }
    }

    // AUDIO MODE (DEFAULT): Full-length native HTML5 <audio> stream (no YouTube bot-check issues!)
    if (!prefersFullStreamEngine(track)) {
      loadIntoHtml5Audio(track.audioUrl, 0);
      return;
    }

    // Upgrade 30s iTunes/Deezer previews or empty-audio YouTube tracks to Full-Length JioSaavn / SoundCloud / Audius audio
    setIsResolvingStream(true);
    const fullPatch = await resolveFullAudioForTrack(track);
    if (seq !== playRequestSeqRef.current) return;
    setIsResolvingStream(false);

    if (fullPatch?.audioUrl) {
      mergeTrackMetadata(track.id, fullPatch);
      if (fullPatch.durationSeconds) setDuration(fullPatch.durationSeconds);
      loadIntoHtml5Audio(fullPatch.audioUrl, 0);
      return;
    }

    // Fallback to preview audioUrl if available
    if (track.audioUrl) {
      loadIntoHtml5Audio(track.audioUrl, 0);
      return;
    }

    // Final fallback: YouTube audio
    const ytId = await resolveYoutubeIdForTrack(track);
    if (seq !== playRequestSeqRef.current) return;
    if (ytId) {
      loadIntoYouTubeEngine(ytId, 0);
    }
  };

  const switchToAudioMode = async () => {
    const target = currentTrackRef.current;
    const resumeAt =
      engineModeRef.current === 'youtube'
        ? Math.floor(ytPlayerRef.current?.getCurrentTime?.() || currentTime || 0)
        : Math.floor(audioRef.current?.currentTime || currentTime || 0);

    setPlaybackMode('audio');
    setVideoBlockedNotice(null);
    clearYtWatchdog();

    if (!target) return;

    if (engineModeRef.current === 'youtube') {
      if (ytReadyRef.current && ytPlayerRef.current?.pauseVideo) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // ignore
        }
      }
      if (target.isFullTrack && target.audioUrl) {
        loadIntoHtml5Audio(target.audioUrl, resumeAt);
        return;
      }
      setIsResolvingStream(true);
      const fullPatch = await resolveFullAudioForTrack(target);
      setIsResolvingStream(false);
      if (fullPatch?.audioUrl) {
        mergeTrackMetadata(target.id, fullPatch);
        loadIntoHtml5Audio(fullPatch.audioUrl, resumeAt);
      } else if (target.audioUrl) {
        loadIntoHtml5Audio(target.audioUrl, resumeAt);
      }
    }
  };

  const switchToVideoMode = async (track?: Track) => {
    if (!user) return;
    const target = track || currentTrackRef.current;
    const isSameTrack = Boolean(target && currentTrackRef.current?.id === target.id);
    const resumeAt = isSameTrack
      ? Math.floor(audioRef.current?.currentTime || currentTime || 0)
      : 0;

    setPlaybackMode('video');
    playbackModeRef.current = 'video';
    setIsCinemaOpen(true);

    if (!target) return;

    if (!isSameTrack) {
      await playTrack(target);
      return;
    }

    // Hand off seamlessly from HTML5 audio to YouTube video at the exact second
    if (engineModeRef.current === 'html5') {
      setIsResolvingStream(true);
      const ytId = await resolveYoutubeIdForTrack(target);
      setIsResolvingStream(false);
      if (ytId) {
        if (!target.youtubeId) mergeTrackMetadata(target.id, { youtubeId: ytId });
        loadIntoYouTubeEngine(ytId, resumeAt);
      } else {
        setVideoBlockedNotice('No matching music video was found for this recording.');
      }
    }
  };

  const togglePlay = () => {
    if (!currentTrack || !user) return;
    if (engineModeRef.current === 'youtube' && ytReadyRef.current && ytPlayerRef.current) {
      try {
        if (isPlaying) {
          ytPlayerRef.current.pauseVideo();
          setIsPlaying(false);
        } else {
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
        }
      } catch {
        // ignore
      }
      return;
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  };

  const seekTo = (time: number) => {
    setCurrentTime(time);
    if (engineModeRef.current === 'youtube' && ytReadyRef.current && ytPlayerRef.current?.seekTo) {
      try {
        ytPlayerRef.current.seekTo(time, true);
      } catch {
        // ignore
      }
      return;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const setVolume = (vol: number) => {
    setVolumeState(vol);
  };

  const toggleShuffle = () => setIsShuffle((s) => !s);
  const toggleRepeat = () => setIsRepeat((r) => !r);

  const playNext = () => {
    if (!currentTrack || queue.length === 0) return;
    const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);
    const nextIndex = getNextTrackIndex(currentIndex, queue.length, isShuffle);
    if (nextIndex >= 0 && queue[nextIndex]) {
      playTrack(queue[nextIndex]);
    }
  };

  playNextRef.current = playNext;

  const playPrev = () => {
    if (!currentTrack || queue.length === 0) return;
    const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
    playTrack(queue[prevIndex]);
  };

  const toggleLikeTrack = (trackOrId: Track | string) => {
    const id = typeof trackOrId === 'string' ? trackOrId : trackOrId.id;
    const incomingTrack = typeof trackOrId === 'string' ? null : trackOrId;

    const updateList = (list: Track[]) =>
      list.map((t) =>
        t.id === id
          ? {
              ...t,
              isLiked: !t.isLiked,
              likesCount: !t.isLiked ? t.likesCount + 1 : Math.max(0, t.likesCount - 1),
            }
          : t
      );

    setTracks((prev) => {
      const exists = prev.some((t) => t.id === id);
      if (!exists && incomingTrack) {
        return [
          { ...incomingTrack, isLiked: true, likesCount: incomingTrack.likesCount + 1 },
          ...prev,
        ];
      }
      return updateList(prev);
    });
    setGlobalSearchResults(updateList);
    setChartTracks(updateList);

    if (currentTrack?.id === id) {
      setCurrentTrack((prev) =>
        prev
          ? {
              ...prev,
              isLiked: !prev.isLiked,
              likesCount: !prev.isLiked ? prev.likesCount + 1 : Math.max(0, prev.likesCount - 1),
            }
          : null
      );
    }
    if (selectedTrackDetail?.id === id) {
      setSelectedTrackDetail((prev) =>
        prev
          ? {
              ...prev,
              isLiked: !prev.isLiked,
              likesCount: !prev.isLiked ? prev.likesCount + 1 : Math.max(0, prev.likesCount - 1),
            }
          : null
      );
    }
  };

  const hypeTrack = (trackOrId: Track | string) => {
    const id = typeof trackOrId === 'string' ? trackOrId : trackOrId.id;
    const incomingTrack = typeof trackOrId === 'string' ? null : trackOrId;

    const updateList = (list: Track[]) =>
      list.map((t) => (t.id === id ? { ...t, hypeCount: t.hypeCount + 1 } : t));

    setTracks((prev) => {
      const exists = prev.some((t) => t.id === id);
      if (!exists && incomingTrack) {
        return [{ ...incomingTrack, hypeCount: incomingTrack.hypeCount + 1 }, ...prev];
      }
      return updateList(prev);
    });
    setGlobalSearchResults(updateList);
    setChartTracks(updateList);

    if (currentTrack?.id === id) {
      setCurrentTrack((prev) => (prev ? { ...prev, hypeCount: prev.hypeCount + 1 } : null));
    }
    if (selectedTrackDetail?.id === id) {
      setSelectedTrackDetail((prev) => (prev ? { ...prev, hypeCount: prev.hypeCount + 1 } : null));
    }
  };

  const addComment = (trackId: string, content: string) => {
    if (!user || !content.trim()) return;
    const newComment: Comment = {
      id: `c-${Date.now()}`,
      trackId,
      userId: user.id,
      userName: user.displayName,
      userAvatar: user.avatarUrl,
      content: content.trim(),
      timestamp: 'Just now',
      likesCount: 0,
    };
    setComments((prev) => [newComment, ...prev]);
  };

  const createPlaylist = (title: string, description: string, coverUrl: string) => {
    if (!user || !title.trim()) return;
    const newPlaylist: Playlist = {
      id: `pl-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || 'Custom listener collection.',
      coverUrl: coverUrl.trim() || '/src/assets/images/playlist_global_hits_1796479488815.jpg',
      creatorId: user.id,
      creatorName: user.displayName,
      trackIds: [],
      isPublic: true,
      likesCount: 1,
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
  };

  const addTrackToPlaylist = (playlistId: string, track: Track) => {
    setTracks((prev) => (prev.some((t) => t.id === track.id) ? prev : [track, ...prev]));
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id === playlistId && !pl.trackIds.includes(track.id)) {
          const updated = { ...pl, trackIds: [...pl.trackIds, track.id] };
          if (selectedPlaylistDetail?.id === playlistId) {
            setSelectedPlaylistDetail(updated);
          }
          return updated;
        }
        return pl;
      })
    );
  };

  const deletePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    if (selectedPlaylistDetail?.id === playlistId) {
      setSelectedPlaylistDetail(null);
      setActiveTab('library');
    }
  };

  const removeTrackFromPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id === playlistId) {
          const updated = { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) };
          if (selectedPlaylistDetail?.id === playlistId) {
            setSelectedPlaylistDetail(updated);
          }
          return updated;
        }
        return pl;
      })
    );
  };

  const searchGlobalMusic = async (query: string, source = 'all') => {
    const clean = query.trim();
    if (!clean) {
      setGlobalSearchResults([]);
      return;
    }
    setIsSearchingGlobal(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `/api/music/search?q=${encodeURIComponent(clean)}&source=${encodeURIComponent(source)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to search global catalog');
      }
      setGlobalSearchResults(Array.isArray(data.tracks) ? data.tracks : []);
    } catch (err: any) {
      setSearchError(err.message || 'Search failed');
      setGlobalSearchResults([]);
    } finally {
      setIsSearchingGlobal(false);
    }
  };

  const searchByExpression = async (description: string, cues: string[]) => {
    const clean = description.trim();
    if (clean.length < 3 && cues.length === 0) {
      setExpressionError('Describe how the song started, felt, or a line you remember.');
      return;
    }
    setIsSearchingExpression(true);
    setExpressionError(null);
    try {
      const res = await fetch('/api/music/expression-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: clean, cues }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Memory & Feeling search failed');
      }
      setExpressionResults(Array.isArray(data.matches) ? data.matches : []);
    } catch (err: any) {
      setExpressionError(err.message || 'Memory search failed');
      setExpressionResults([]);
    } finally {
      setIsSearchingExpression(false);
    }
  };

  const loadGlobalCharts = async (country = 'global') => {
    setIsLoadingCharts(true);
    try {
      const res = await fetch(`/api/music/charts?country=${encodeURIComponent(country)}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.tracks)) {
        setChartTracks(data.tracks);
      }
    } catch {
      // keep existing charts on transient network error
    } finally {
      setIsLoadingCharts(false);
    }
  };

  const fetchLyricsForTrack = async (track: Track): Promise<string> => {
    if (track.lyrics) return track.lyrics;
    try {
      const res = await fetch(
        `/api/music/lyrics?artist=${encodeURIComponent(track.artist)}&title=${encodeURIComponent(track.title)}`
      );
      const data = await res.json();
      const text = typeof data.lyrics === 'string' ? data.lyrics : '';
      if (text) {
        setTracks((prev) => prev.map((t) => (t.id === track.id ? { ...t, lyrics: text } : t)));
        if (currentTrack?.id === track.id) {
          setCurrentTrack((prev) => (prev ? { ...prev, lyrics: text } : null));
        }
        if (selectedTrackDetail?.id === track.id) {
          setSelectedTrackDetail((prev) => (prev ? { ...prev, lyrics: text } : null));
        }
      }
      return text;
    } catch {
      return '';
    }
  };

  const generateAIDJPlaylist = async (prompt: string, mood: string) => {
    setIsGeneratingAI(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai-dj', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, mood }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI DJ playlist');
      }
      if (Array.isArray(data.tracks) && data.tracks.length > 0) {
        const aiTracks: Track[] = data.tracks;
        setTracks((prev) => [...aiTracks, ...prev]);
        if (user) {
          const newPl: Playlist = {
            id: `ai-pl-${Date.now()}`,
            title: `AI Mix: ${prompt.slice(0, 28)}`,
            description: `Curated by GlobalBeat AI DJ for ${mood}`,
            coverUrl: aiTracks[0].coverUrl || '/src/assets/images/cover_midnight_vinyl_1796479487604.jpg',
            creatorId: user.id,
            creatorName: 'GlobalBeat AI DJ',
            trackIds: aiTracks.map((t) => t.id),
            isPublic: true,
            likesCount: 1,
          };
          setPlaylists((prev) => [newPl, ...prev]);
          setSelectedPlaylistDetail(newPl);
          setActiveTab('playlist');
          playTrack(aiTracks[0], aiTracks);
        }
      } else {
        throw new Error('No playable tracks were matched for that prompt. Try a broader query.');
      }
    } catch (err: any) {
      setAiError(err.message || 'AI DJ generation failed');
      throw err;
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const clearOfflineError = () => setOfflineError(null);

  const isTrackSavedOffline = (trackId: string) =>
    offlineRecords.some((rec) => rec.id === trackId);

  const downloadTrackForOffline = async (track: Track) => {
    if (!user) return;
    if (downloadingTrackIds[track.id] !== undefined) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setOfflineError('Connect to the internet to download new songs.');
      return;
    }

    setOfflineError(null);
    setDownloadingTrackIds((prev) => ({ ...prev, [track.id]: 0 }));

    try {
      let targetTrack = track;
      const needsFullAudio =
        !targetTrack.audioUrl ||
        targetTrack.audioUrl === '' ||
        (targetTrack.source === 'itunes' && !targetTrack.isFullTrack);

      if (needsFullAudio) {
        const fullPatch = await resolveFullAudioForTrack(targetTrack);
        if (fullPatch?.audioUrl) {
          targetTrack = { ...targetTrack, ...fullPatch };
          mergeTrackMetadata(targetTrack.id, fullPatch);
        } else {
          throw new Error(`Direct audio stream could not be verified for "${targetTrack.title}".`);
        }
      }

      const sourceUrl = targetTrack.audioUrl;
      if (!sourceUrl) {
        throw new Error('No downloadable audio stream available for this track.');
      }

      const fetchEndpoint =
        sourceUrl.startsWith('/api/music/sc-hls/') || sourceUrl.startsWith('https://')
          ? `/api/music/download?url=${encodeURIComponent(sourceUrl)}`
          : sourceUrl;

      const audioRes = await fetch(fetchEndpoint);
      if (!audioRes.ok) {
        throw new Error('Failed to download track audio.');
      }

      const contentType = audioRes.headers.get('content-type') || 'audio/mpeg';
      const contentLengthHeader = audioRes.headers.get('content-length');
      const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : 0;

      let audioBlob: Blob;
      if (audioRes.body && typeof audioRes.body.getReader === 'function') {
        const reader = audioRes.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            const pct = totalBytes > 0 ? Math.min(99, Math.round((received / totalBytes) * 100)) : -1;
            setDownloadingTrackIds((prev) => ({ ...prev, [track.id]: pct }));
          }
        }
        audioBlob = new Blob(chunks, { type: contentType });
      } else {
        audioBlob = await audioRes.blob();
      }

      if (audioBlob.size < 1024) {
        throw new Error('Downloaded audio file was empty or incomplete.');
      }

      // Optionally cache artwork blob so saved tracks display covers offline
      let coverBlob: Blob | undefined;
      if (targetTrack.coverUrl) {
        try {
          const coverEndpoint = targetTrack.coverUrl.startsWith('https://')
            ? `/api/music/download-cover?url=${encodeURIComponent(targetTrack.coverUrl)}`
            : targetTrack.coverUrl;
          const covRes = await fetch(coverEndpoint);
          if (covRes.ok) {
            coverBlob = await covRes.blob();
          }
        } catch {
          // ignore cover fetch failure; audio download still succeeds
        }
      }

      await saveOfflineTrack(targetTrack, audioBlob, coverBlob);
      try {
        await navigator.storage?.persist?.();
      } catch {
        // optional browser persistence hint
      }
      await refreshOfflineVault();
    } catch (err: any) {
      setOfflineError(err?.message || 'Offline download failed.');
    } finally {
      setDownloadingTrackIds((prev) => {
        const next = { ...prev };
        delete next[track.id];
        return next;
      });
    }
  };

  const downloadTrackToDevice = async (track: Track) => {
    try {
      let targetTrack = track;
      const needsFullAudio =
        !targetTrack.audioUrl ||
        targetTrack.audioUrl === '' ||
        (targetTrack.source === 'itunes' && !targetTrack.isFullTrack);

      if (needsFullAudio) {
        const fullPatch = await resolveFullAudioForTrack(targetTrack);
        if (fullPatch?.audioUrl) {
          targetTrack = { ...targetTrack, ...fullPatch };
          mergeTrackMetadata(targetTrack.id, fullPatch);
        } else {
          throw new Error(`Direct audio stream could not be verified for "${targetTrack.title}".`);
        }
      }
      const sourceUrl = targetTrack.audioUrl;
      if (!sourceUrl) throw new Error('No audio URL available for this track.');

      const fetchEndpoint =
        sourceUrl.startsWith('/api/music/sc-hls/') || sourceUrl.startsWith('https://')
          ? `/api/music/download?url=${encodeURIComponent(sourceUrl)}`
          : sourceUrl;

      const res = await fetch(fetchEndpoint);
      if (!res.ok) throw new Error('Failed to download audio file');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeTitle = (targetTrack.title || 'track').replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '_');
      const safeArtist = (targetTrack.artist || 'artist').replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '_');
      a.download = `${safeArtist} - ${safeTitle}.mp3`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      setOfflineError(err?.message || 'Device download failed.');
    }
  };

  const removeOfflineTrack = async (trackId: string) => {
    await deleteOfflineTrack(trackId);
    await refreshOfflineVault();
  };

  const clearOfflineVault = async () => {
    await clearAllOfflineTracks();
    await refreshOfflineVault();
  };

  return (
    <MusicContext.Provider
      value={{
        user,
        signIn,
        signUp,
        logout,
        updateProfile,
        updateTastePreferences,
        tracks,
        recommendedTracks,
        isLoadingRecommendations,
        loadPersonalizedRecommendations,
        globalSearchResults,
        isSearchingGlobal,
        searchError,
        searchGlobalMusic,
        expressionResults,
        isSearchingExpression,
        expressionError,
        searchByExpression,
        chartTracks,
        isLoadingCharts,
        loadGlobalCharts,
        recentlyPlayed,
        playlists,
        comments,
        currentTrack,
        isPlaying,
        isResolvingStream,
        currentTime,
        duration,
        volume,
        isShuffle,
        isRepeat,
        queue,
        eqPreset,
        setEqPreset: handleSetEqPreset,
        eqBands,
        setEqBand,
        isSpatialAudio,
        toggleSpatialAudio,
        isVolumeNormalized,
        toggleVolumeNormalization,
        sleepTimerMinutes,
        setSleepTimer,
        playbackMode,
        switchToAudioMode,
        switchToVideoMode,
        videoBlockedNotice,
        isCinemaOpen,
        setIsCinemaOpen,
        activeYoutubeId,
        videoViewportRect,
        setVideoViewportRect,
        playTrack,
        togglePlay,
        seekTo,
        setVolume,
        toggleShuffle,
        toggleRepeat,
        playNext,
        playPrev,
        toggleLikeTrack,
        hypeTrack,
        addComment,
        createPlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        fetchLyricsForTrack,
        generateAIDJPlaylist,
        isGeneratingAI,
        aiError,
        activeTab,
        setActiveTab,
        searchQueryInput,
        setSearchQueryInput,
        searchInitialMode,
        setSearchInitialMode,
        selectedTrackDetail,
        setSelectedTrackDetail,
        selectedPlaylistDetail,
        setSelectedPlaylistDetail,
        offlineRecords,
        downloadingTrackIds,
        offlineStorageSummary,
        offlineError,
        clearOfflineError,
        isTrackSavedOffline,
        downloadTrackForOffline,
        downloadTrackToDevice,
        removeOfflineTrack,
        clearOfflineVault,
        sharingTrack,
        openShareModal,
        closeShareModal,
        artistProfiles,
        followedArtistIds,
        selectedArtistId,
        setSelectedArtistId,
        toggleFollowArtist,
        getOrCreateArtistProfile,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
};

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) throw new Error('useMusic must be used within a MusicProvider');
  return context;
};
