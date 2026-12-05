import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDuration,
  parseDurationSeconds,
  prefersFullStreamEngine,
  cleanLyricsQuery,
  formatCompactCount,
  deduplicateTracks,
  sortTracksByHype,
  filterTracks,
  validateProfileUpdate,
  getNextTrackIndex,
  formatBytes,
  calculateStoragePercent,
  validateSignUpStep1,
  validatePasswordStrength,
  filterCreatorsDirectory,
  buildRecommendationQueries,
  rankTracksForUser,
} from './musicLogic';
import { Track } from '../types';

const sampleTracks: Track[] = [
  {
    id: '1',
    title: 'Midnight Rain',
    artist: 'Lo-Fi Panda',
    album: 'Night Study',
    genre: 'Lo-Fi',
    duration: '2:58',
    coverUrl: '',
    audioUrl: 'https://example.com/1.m4a',
    source: 'itunes',
    isFullTrack: false,
    lyrics: '',
    hypeCount: 150,
    likesCount: 50,
    year: 2025,
  },
  {
    id: '2',
    title: 'Midnight Rain',
    artist: 'Lo-Fi Panda',
    album: 'Night Study',
    genre: 'Lo-Fi',
    duration: '3:10',
    coverUrl: '',
    audioUrl: 'https://example.com/1-full.mp3',
    source: 'audius',
    isFullTrack: true,
    lyrics: '',
    hypeCount: 200,
    likesCount: 80,
    year: 2025,
  },
  {
    id: '3',
    title: 'Alo',
    artist: 'Tahsan',
    album: 'Ichchhe',
    genre: 'Pop',
    duration: '4:15',
    coverUrl: '',
    audioUrl: 'https://example.com/alo.m4a',
    source: 'itunes',
    isFullTrack: false,
    lyrics: '',
    hypeCount: 950,
    likesCount: 400,
    year: 2011,
  },
];

test('formatDuration formats seconds into mm:ss', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(225.8), '3:45');
  assert.equal(formatDuration(Number.NaN), '0:00');
});

test('parseDurationSeconds parses mm:ss and hh:mm:ss', () => {
  assert.equal(parseDurationSeconds('3:45'), 225);
  assert.equal(parseDurationSeconds('16:21'), 981);
  assert.equal(parseDurationSeconds('1:02:05'), 3725);
  assert.equal(parseDurationSeconds('bad'), 0);
});

test('prefersFullStreamEngine routes 30s previews and youtube tracks to full engine', () => {
  assert.equal(prefersFullStreamEngine(sampleTracks[0]), true);
  assert.equal(prefersFullStreamEngine(sampleTracks[1]), false);
});

test('formatCompactCount formats thousands and millions cleanly', () => {
  assert.equal(formatCompactCount(420), '420');
  assert.equal(formatCompactCount(15400), '15.4K');
  assert.equal(formatCompactCount(2300000), '2.3M');
});

test('deduplicateTracks prefers full-length tracks while merging metadata', () => {
  const deduped = deduplicateTracks(sampleTracks);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].id, '2');
  assert.equal(deduped[0].isFullTrack, true);
});

test('sortTracksByHype orders highest hype first without mutating input', () => {
  const sorted = sortTracksByHype(sampleTracks);
  assert.equal(sorted[0].id, '3');
  assert.equal(sampleTracks[0].id, '1');
});

test('filterTracks filters by query and genre', () => {
  assert.equal(filterTracks(sampleTracks, 'Tahsan', 'All').length, 1);
  assert.equal(filterTracks(sampleTracks, '', 'Lo-Fi').length, 2);
  assert.equal(filterTracks(sampleTracks, 'Tahsan', 'Lo-Fi').length, 0);
});

test('validateProfileUpdate enforces valid display name and username', () => {
  assert.equal(validateProfileUpdate('Alex River', 'alex_river').valid, true);
  assert.equal(validateProfileUpdate('A', 'alex_river').valid, false);
  assert.equal(validateProfileUpdate('Alex River', 'bad user!').valid, false);
});

test('getNextTrackIndex advances sequentially and avoids repeating current track on shuffle', () => {
  assert.equal(getNextTrackIndex(0, 3, false), 1);
  assert.equal(getNextTrackIndex(2, 3, false), 0);
  assert.equal(getNextTrackIndex(1, 3, true, () => 0.4), 2);
});

test('cleanLyricsQuery strips YouTube suffixes, pipes, and featuring tags', () => {
  const cleaned = cleanLyricsQuery(
    'Oniket Prantor || অনিকেত প্রান্তর (Official Lyrical Video) [HD]',
    'Artcell - Topic, Guest'
  );
  assert.equal(cleaned.title, 'Oniket Prantor');
  assert.equal(cleaned.artist, 'Artcell');
});

test('formatBytes formats bytes into KB, MB, and GB cleanly', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024 * 1024 * 4.5), '4.5 MB');
  assert.equal(formatBytes(1024 * 1024 * 1024 * 1.25), '1.25 GB');
});

test('calculateStoragePercent returns bounded storage percentage', () => {
  assert.equal(calculateStoragePercent(50, 200), 25);
  assert.equal(calculateStoragePercent(300, 200), 100);
  assert.equal(calculateStoragePercent(50, null), 0);
});

test('validateSignUpStep1 enforces valid email, name, username, and password', () => {
  assert.equal(validateSignUpStep1('Nadia Islam', 'nadia_bd', 'nadia@example.com', 'secret12').valid, true);
  assert.equal(validateSignUpStep1('Nadia Islam', 'nadia_bd', 'bad-email', 'secret12').valid, false);
  assert.equal(validateSignUpStep1('Nadia Islam', 'nadia_bd', 'nadia@example.com', '123').valid, false);
});

test('validatePasswordStrength classifies weak, good, and strong passwords', () => {
  assert.equal(validatePasswordStrength('123').score, 0);
  assert.equal(validatePasswordStrength('abcdef').score, 1);
  assert.equal(validatePasswordStrength('abcdefgh').score, 2);
  assert.equal(validatePasswordStrength('Passw0rd!').score, 3);
});

test('filterCreatorsDirectory prioritizes creators matching selected categories and filters query', () => {
  const list = [
    { name: 'Coldplay', genre: 'Indie & Acoustic', region: 'UK' },
    { name: 'Artcell', genre: 'Bangla Rock & Band', region: 'Bangladesh' },
    { name: 'Tahsan', genre: 'Bangla Romantic & Adhunik', region: 'Bangladesh' },
  ];
  const prioritized = filterCreatorsDirectory(list, '', ['Bangla Rock & Band']);
  assert.equal(prioritized[0].name, 'Artcell');
  const searched = filterCreatorsDirectory(list, 'tah', []);
  assert.equal(searched.length, 1);
  assert.equal(searched[0].name, 'Tahsan');
});

test('buildRecommendationQueries prioritizes selected creators and mapped categories', () => {
  const queries = buildRecommendationQueries(
    ['Bangla Rock & Band', 'Lo-Fi & Night Chill'],
    ['Artcell', 'Tahsan'],
    { 'Bangla Rock & Band': 'Artcell Warfaze Rock' }
  );
  assert.equal(queries[0], 'Artcell');
  assert.equal(queries[1], 'Tahsan');
  assert.equal(queries[2], 'Artcell Warfaze Rock');
});

test('rankTracksForUser places tracks from chosen creators & genres first without mutating input', () => {
  const ranked = rankTracksForUser(sampleTracks, ['Lo-Fi'], ['Tahsan']);
  assert.equal(ranked[0].artist, 'Tahsan');
  assert.equal(sampleTracks[0].id, '1');
});

test('extractExpressionSearchQuery prioritizes quoted remembered lyrics or clean content keywords', async () => {
  const { extractExpressionSearchQuery, parseGeminiErrorMessage } = await import('./musicLogic');
  assert.equal(
    extractExpressionSearchQuery("The line was 'hello from the other side' on piano", ['Opening Line']),
    'hello from the other side'
  );
  const kw = extractExpressionSearchQuery('Bangla acoustic rain guitar song memories', ['Rain & Nostalgia']);
  assert.equal(kw.includes('Bangla') && kw.includes('rain'), true);
  assert.equal(
    parseGeminiErrorMessage('{"error":{"code":503,"message":"Model overloaded"}}'),
    'Model overloaded'
  );
});




