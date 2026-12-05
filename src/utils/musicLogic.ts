import type { Track } from '../types.ts';

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function parseDurationSeconds(label: string): number {
  if (!label || typeof label !== 'string') return 0;
  const parts = label
    .trim()
    .split(':')
    .map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

export function prefersFullStreamEngine(track: Track): boolean {
  if (track.isFullTrack && track.audioUrl) return false;
  return true;
}

const KNOWN_LABELS = [
  'zee music company',
  't-series',
  'tseries',
  'sony music india',
  'sonymusicindiavevo',
  'yrf',
  'tips official',
  'tips music',
  'speed records',
  'eros now',
  'geet mp3',
  'white hill music',
  'saregama',
  'venus',
  'svf',
  'times music',
  'aditya music',
  'lahari music',
  'youtube music',
  't-series apna punjab',
  'rajshri',
  'shemaroo',
  'drj records',
  'desi music factory',
  'dm - desi music factory',
  't-series bhakti sagar',
];

export function cleanLyricsQuery(title: string, artist: string): { title: string; artist: string } {
  let cleanArtist = (artist || '')
    .split(/,|&|\bfeat\.?\b|\bft\.?\b/i)[0]
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  let cleanTitle = (title || '').trim();

  const isLabel =
    KNOWN_LABELS.some((l) => cleanArtist.toLowerCase().includes(l)) ||
    /\b(records|music company|official channel|vevo)\b/i.test(cleanArtist);

  if (isLabel) {
    cleanArtist = '';
  }

  // Look for separators in title: "Song Name | Artist"
  const pipeParts = cleanTitle.split(/\s*(?:\|\||\|)\s*/);
  if (pipeParts.length > 1) {
    cleanTitle = pipeParts[0];
    if (!cleanArtist && pipeParts[1]) {
      const candidateArtist = pipeParts[1].replace(/^(?:ft\.?|feat\.?|singer:?)\s*/i, '').trim();
      if (!KNOWN_LABELS.some((l) => candidateArtist.toLowerCase().includes(l))) {
        cleanArtist = candidateArtist;
      }
    }
  }

  cleanTitle = cleanTitle
    .replace(/\(.*?(official|lyric|lyrical|video|audio|hd|4k|live|remix|cover).*?\)/gi, '')
    .replace(/\[.*?\]/g, '')
    .replace(/\b(official\s+(?:music\s+)?video|lyrical\s+video|full\s+song|audio|title\s+track)\b/gi, '')
    .replace(/[\s\-_:]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  // If title was "Artist - Song" and cleanArtist is missing
  if (cleanTitle.includes(' - ') && !cleanArtist) {
    const dashParts = cleanTitle.split(/\s+-\s+/);
    if (dashParts.length === 2) {
      cleanArtist = dashParts[0].trim();
      cleanTitle = dashParts[1].trim();
    }
  }

  return {
    title: cleanTitle || title.trim(),
    artist: cleanArtist || (isLabel ? '' : artist.trim()),
  };
}

export function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(Math.floor(count));
}

export function normalizeTrackKey(title: string, artist: string): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .split(/\s*(?:\|\||\|)\s*/)[0]
      .replace(/\(.*?\)|\[.*?\]/g, '')
      .replace(/[^a-z0-9\u0980-\u09FF]+/g, ' ')
      .trim();
  return `${clean(title)}::${clean(artist)}`;
}

export function deduplicateTracks(tracks: Track[]): Track[] {
  const map = new Map<string, Track>();
  for (const track of tracks) {
    const key = normalizeTrackKey(track.title, track.artist);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, track);
      continue;
    }
    const currentScore =
      (track.isFullTrack && track.audioUrl ? 8 : 0) +
      (track.audioUrl ? 3 : 0) +
      (track.youtubeId ? 2 : 0) +
      (track.coverUrl ? 1 : 0);
    const existingScore =
      (existing.isFullTrack && existing.audioUrl ? 8 : 0) +
      (existing.audioUrl ? 3 : 0) +
      (existing.youtubeId ? 2 : 0) +
      (existing.coverUrl ? 1 : 0);
    if (currentScore > existingScore) {
      map.set(key, {
        ...track,
        audioUrl: track.audioUrl || existing.audioUrl,
        youtubeId: track.youtubeId || existing.youtubeId,
        hypeCount: Math.max(track.hypeCount, existing.hypeCount),
      });
    } else {
      map.set(key, {
        ...existing,
        audioUrl: existing.audioUrl || track.audioUrl,
        youtubeId: existing.youtubeId || track.youtubeId,
        hypeCount: Math.max(track.hypeCount, existing.hypeCount),
      });
    }
  }
  return Array.from(map.values());
}

export function sortTracksByHype(tracks: Track[]): Track[] {
  return [...tracks].sort((a, b) => b.hypeCount - a.hypeCount);
}

export function filterTracks(tracks: Track[], query: string, genre: string): Track[] {
  const q = query.trim().toLowerCase();
  const g = genre.trim().toLowerCase();
  return tracks.filter((track) => {
    const matchesQuery =
      !q ||
      track.title.toLowerCase().includes(q) ||
      track.artist.toLowerCase().includes(q) ||
      track.album.toLowerCase().includes(q) ||
      track.genre.toLowerCase().includes(q);
    const matchesGenre = !g || g === 'all' || track.genre.toLowerCase().includes(g);
    return matchesQuery && matchesGenre;
  });
}

export function validateProfileUpdate(
  displayName: string,
  username: string
): { valid: boolean; error?: string } {
  const cleanName = displayName.trim();
  const cleanUsername = username.trim().replace(/^@/, '');
  if (cleanName.length < 2) {
    return { valid: false, error: 'Display name must be at least 2 characters.' };
  }
  if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(cleanUsername)) {
    return {
      valid: false,
      error: 'Username must be 3–24 characters (letters, numbers, _, ., -).',
    };
  }
  return { valid: true };
}

export function getNextTrackIndex(
  currentIndex: number,
  queueLength: number,
  isShuffle: boolean,
  rng: () => number = Math.random
): number {
  if (queueLength <= 0) return -1;
  if (queueLength === 1) return 0;
  if (isShuffle) {
    let candidate = Math.floor(rng() * queueLength);
    if (candidate === currentIndex) {
      candidate = (currentIndex + 1) % queueLength;
    }
    return candidate;
  }
  return (currentIndex + 1) % queueLength;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function calculateStoragePercent(usedBytes: number, quotaBytes: number | null): number {
  if (!quotaBytes || quotaBytes <= 0 || !Number.isFinite(usedBytes) || usedBytes <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((usedBytes / quotaBytes) * 1000) / 10));
}

export function validateSignUpStep1(
  displayName: string,
  username: string,
  email: string,
  password: string
): { valid: boolean; error?: string } {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  const profileCheck = validateProfileUpdate(displayName, username);
  if (!profileCheck.valid) {
    return profileCheck;
  }
  if (!password || password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters.' };
  }
  return { valid: true };
}

export function validatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3;
  label: 'Too short' | 'Weak' | 'Good' | 'Strong';
} {
  if (password.length < 6) return { score: 0, label: 'Too short' };
  let points = 1;
  if (password.length >= 8) points++;
  if (/[A-Z]/.test(password) && /[0-9!@#$%^&*]/.test(password)) points++;
  if (points >= 3) return { score: 3, label: 'Strong' };
  if (points === 2) return { score: 2, label: 'Good' };
  return { score: 1, label: 'Weak' };
}

export function filterCreatorsDirectory<
  T extends { name: string; genre: string; region: string; tagline?: string }
>(creators: T[], query: string, preferredCategories: string[] = []): T[] {
  const q = query.trim().toLowerCase();
  const catLower = preferredCategories.map((c) => c.toLowerCase());

  const filtered = creators.filter((c) => {
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.genre.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q) ||
      (c.tagline ? c.tagline.toLowerCase().includes(q) : false)
    );
  });

  if (catLower.length === 0) return filtered;

  return [...filtered].sort((a, b) => {
    const aMatch = catLower.some((cat) => a.genre.toLowerCase().includes(cat) || cat.includes(a.genre.toLowerCase()));
    const bMatch = catLower.some((cat) => b.genre.toLowerCase().includes(cat) || cat.includes(b.genre.toLowerCase()));
    if (aMatch === bMatch) return 0;
    return aMatch ? -1 : 1;
  });
}

export function buildRecommendationQueries(
  favoriteGenres: string[],
  favoriteCreators: string[],
  categoryQueryLookup: Record<string, string> = {}
): string[] {
  const queries: string[] = [];
  for (const creator of favoriteCreators.slice(0, 3)) {
    const clean = creator.trim();
    if (clean) queries.push(clean);
  }
  for (const genre of favoriteGenres.slice(0, 3)) {
    const mapped = categoryQueryLookup[genre] || genre;
    const clean = mapped.trim();
    if (clean && !queries.includes(clean)) {
      queries.push(clean);
    }
  }
  if (queries.length === 0) {
    queries.push('Global Top Hits 2026', 'Coke Studio Bangla');
  }
  return queries.slice(0, 4);
}

export function rankTracksForUser(
  tracks: Track[],
  favoriteGenres: string[],
  favoriteCreators: string[]
): Track[] {
  const creatorsLower = favoriteCreators.map((c) => c.trim().toLowerCase()).filter(Boolean);
  const genresLower = favoriteGenres
    .flatMap((g) => g.toLowerCase().split(/[&,]/))
    .map((token) => token.trim())
    .filter((token) => token.length >= 3);

  const scoreTrack = (t: Track): number => {
    let score = 0;
    const artistLower = t.artist.toLowerCase();
    const titleLower = t.title.toLowerCase();
    const genreLower = t.genre.toLowerCase();
    const albumLower = t.album.toLowerCase();

    for (const c of creatorsLower) {
      if (artistLower.includes(c) || titleLower.includes(c)) {
        score += 100;
      }
    }
    for (const g of genresLower) {
      if (genreLower.includes(g) || albumLower.includes(g) || titleLower.includes(g)) {
        score += 25;
      }
    }
    if (t.isFullTrack && t.audioUrl) score += 10;
    return score;
  };

  return [...tracks].sort((a, b) => {
    const diff = scoreTrack(b) - scoreTrack(a);
    if (diff !== 0) return diff;
    return b.hypeCount - a.hypeCount;
  });
}

const MEMORY_STOPWORDS = new Set([
  'that', 'this', 'with', 'from', 'starts', 'start', 'opening', 'song', 'music',
  'track', 'feeling', 'felt', 'about', 'very', 'like', 'some', 'line', 'lines',
  'lyrics', 'lyric', 'says', 'said', 'followed', 'emotional', 'slow', 'fast',
  'into', 'then', 'when', 'where', 'what', 'which', 'have', 'been', 'they',
  'একটা', 'গান', 'গানটা', 'দিয়ে', 'শুরু', 'হয়েছিল', 'ছিল', 'লাইন', 'মনে', 'আছে', 'খুব',
]);

export function extractExpressionSearchQuery(description: string, cues: string[] = []): string {
  const quotedMatch = description.match(/['"“‘]([^'"”’]{3,60})['"”’]/);
  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim();
  }
  const tokens = description
    .replace(/[^\p{L}\p{N}\s'-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !MEMORY_STOPWORDS.has(w.toLowerCase()));

  const cueTokens = cues
    .flatMap((c) => c.split(/[\s/&]+/))
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !MEMORY_STOPWORDS.has(w.toLowerCase()));

  const merged = Array.from(new Set([...tokens.slice(0, 6), ...cueTokens.slice(0, 2)]));
  return merged.join(' ').trim() || description.trim().slice(0, 60);
}

export function parseGeminiErrorMessage(rawMessage: string): string {
  const trimmed = (rawMessage || '').trim();
  if (!trimmed) return 'Memory search is temporarily unavailable. Please try again.';
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const msg = parsed?.error?.message || parsed?.message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg.trim();
      }
    } catch {
      // fall through to raw string cleanup
    }
  }
  return trimmed;
}



