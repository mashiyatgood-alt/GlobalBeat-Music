export type TrackSource = 'local' | 'audius' | 'itunes' | 'deezer' | 'youtube' | 'jiosaavn' | 'soundcloud';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: string;
  durationSeconds?: number;
  coverUrl: string;
  audioUrl: string;
  youtubeId?: string;
  source?: TrackSource;
  isFullTrack?: boolean;
  lyrics: string;
  syncedLyrics?: string;
  hypeCount: number;
  likesCount: number;
  year: number;
  isLiked?: boolean;
}

export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  bio: string;
  favoriteGenres: string[];
  favoriteCreators: string[];
  isVerified?: boolean;
}

export interface SignUpPayload {
  email: string;
  password: string;
  username: string;
  displayName: string;
  favoriteGenres: string[];
  favoriteCreators: string[];
}

export interface CategoryOption {
  id: string;
  label: string;
  subtitle: string;
  searchQuery: string;
}

export interface CreatorOption {
  id: string;
  name: string;
  genre: string;
  region: string;
  tagline: string;
  avatarUrl?: string;
}

export interface ExpressionMatch {
  track: Track;
  matchedLyric: string;
  matchReason: string;
  vibeTag: string;
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  creatorId: string;
  creatorName: string;
  trackIds: string[];
  isPublic: boolean;
  likesCount: number;
}

export interface Comment {
  id: string;
  trackId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  timestamp: string;
  likesCount: number;
}

export type EQPreset = 'flat' | 'bass' | 'vocal' | 'electronic' | 'latenight';

export interface ArtistProfile {
  id: string;
  name: string;
  genre: string;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
  followersCount: number;
  monthlyListeners: number;
  isVerified: boolean;
  topSongIds: string[];
}

export type ReportPeriod = 'week' | 'month' | 'year';

export interface ListeningEvent {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  genre: string;
  coverUrl: string;
  durationSeconds: number;
  playedAt: number;
}

export interface ListeningReport {
  period: ReportPeriod;
  totalPlays: number;
  totalSeconds: number;
  uniqueTracks: number;
  uniqueArtists: number;
  streakDays: number;
  peakWindow: string;
  topTracks: Array<{
    trackId: string;
    title: string;
    artist: string;
    coverUrl: string;
    plays: number;
    seconds: number;
  }>;
  topArtists: Array<{
    name: string;
    plays: number;
    seconds: number;
    coverUrl: string;
  }>;
  topGenres: Array<{
    genre: string;
    plays: number;
    percent: number;
  }>;
  dailyBuckets: Array<{
    label: string;
    plays: number;
    minutes: number;
  }>;
}

export type AmbientSoundType = 'none' | 'rain' | 'vinyl' | 'night';

export interface MoodCapsule {
  id: string;
  label: string;
  tagline: string;
  query: string;
  accentColor: string;
  ambientHint: AmbientSoundType;
}

export interface CircadianState {
  windowId: 'morning' | 'afternoon' | 'evening' | 'night';
  greetingLabel: string;
  moodSubtitle: string;
  recommendedMoodId: string;
  glowGradient: string;
}

export interface SyncedLyricLine {
  time: number;
  text: string;
}

export type AudioStylePreset = 'normal' | 'slowed-reverb' | 'nightcore';

export interface JamReaction {
  id: string;
  emoji: string;
  user: string;
  at: number;
}

export interface JamMessage {
  id: string;
  user: string;
  text: string;
  at: number;
}

export interface JamRoomState {
  code: string;
  hostName: string;
  track: Track | null;
  isPlaying: boolean;
  position: number;
  updatedAt: number;
  reactions: JamReaction[];
  queue?: Track[];
  messages?: JamMessage[];
}

export interface ContextRoutine {
  id: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  query: string;
  ambientSound: AmbientSoundType;
  enableCrossfade: boolean;
  accentColor: string;
}


