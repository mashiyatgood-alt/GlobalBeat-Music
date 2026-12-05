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

