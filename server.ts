import path from 'path';
import fs from 'fs';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { spawn } from 'child_process';
import { GoogleGenAI, Type } from '@google/genai';
import {
  cleanLyricsQuery,
  deduplicateTracks,
  extractExpressionSearchQuery,
  formatDuration,
  parseDurationSeconds,
  parseGeminiErrorMessage,
} from './src/utils/musicLogic.ts';
import type { Track } from './src/types.ts';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

async function generateWithModelFallback(contents: string, responseSchema: any): Promise<string> {
  if (!ai) {
    throw new Error('Gemini API key is not configured.');
  }
  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: any = null;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          abortSignal: controller.signal,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      return (response.text ?? '[]').trim();
    } catch (err: any) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

const FETCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
};

async function fetchWithTimeout(url: string, timeoutMs = 6500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, headers: FETCH_HEADERS });
  } finally {
    clearTimeout(timer);
  }
}

// =========================================================================
// SoundCloud Dynamic Client ID & Full-Length HLS Stream Cache
// =========================================================================
let cachedScClientId = 'EIaYzZALUWVfppZ7Y5MXb70vtNM4b2D3';
let scClientIdFetchedAt = 0;
const scTranscodingMap = new Map<string, string>();

async function getSoundCloudClientId(forceRefresh = false): Promise<string> {
  const now = Date.now();
  if (!forceRefresh && cachedScClientId && now - scClientIdFetchedAt < 3600_000) {
    return cachedScClientId;
  }
  try {
    const html = await fetchWithTimeout('https://soundcloud.com/', 5000).then((r) => r.text());
    const scriptMatches = [...html.matchAll(/https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js/g)].map(
      (m) => m[0]
    );
    for (const scriptUrl of scriptMatches.slice(-4)) {
      const js = await fetchWithTimeout(scriptUrl, 5000).then((r) => r.text());
      const m = js.match(/client_id:"([a-zA-Z0-9]{32})"/);
      if (m) {
        cachedScClientId = m[1];
        scClientIdFetchedAt = now;
        return cachedScClientId;
      }
    }
  } catch {
    // keep fallback client id
  }
  return cachedScClientId;
}

async function searchSoundCloud(query: string, limit = 10): Promise<Track[]> {
  try {
    let clientId = await getSoundCloudClientId();
    const runSearch = async (cid: string) =>
      fetchWithTimeout(
        `https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(query)}&client_id=${cid}&limit=${limit}`,
        6000
      );

    let res = await runSearch(clientId);
    if (res.status === 401 || res.status === 403) {
      clientId = await getSoundCloudClientId(true);
      res = await runSearch(clientId);
    }
    if (!res.ok) return [];
    const data = await res.json();
    const collection = Array.isArray(data?.collection) ? data.collection : [];

    const tracks: Track[] = [];
    for (const r of collection) {
      const durMs = Number(r.duration || 0);
      // Only use full-length SoundCloud tracks (skip 30s SNIP previews)
      if (r.policy !== 'ALLOW' || durMs < 45_000) continue;

      const transcodings = Array.isArray(r.media?.transcodings) ? r.media.transcodings : [];
      const hls =
        transcodings.find(
          (t: any) => t.format?.protocol === 'hls' && String(t.preset || '').includes('aac')
        ) || transcodings.find((t: any) => t.format?.protocol === 'hls');
      const progressive = transcodings.find((t: any) => t.format?.protocol === 'progressive');

      if (!hls && !progressive) continue;

      const scId = String(r.id);
      if (hls?.url) {
        scTranscodingMap.set(scId, hls.url);
      } else if (progressive?.url) {
        scTranscodingMap.set(scId, progressive.url);
      }

      if (scTranscodingMap.size > 400) {
        const firstKey = scTranscodingMap.keys().next().value;
        if (firstKey) scTranscodingMap.delete(firstKey);
      }

      const durSec = Math.round(durMs / 1000);
      const art = typeof r.artwork_url === 'string' ? r.artwork_url.replace('-large', '-t500x500') : '';

      tracks.push({
        id: `sc-${scId}`,
        title: r.title || 'Untitled Track',
        artist: r.user?.username || r.user?.full_name || 'SoundCloud Artist',
        album: r.genre ? `${r.genre} Session` : 'Full-Length Audio',
        genre: r.genre || 'Global Streaming',
        duration: formatDuration(durSec),
        durationSeconds: durSec,
        coverUrl: art,
        audioUrl: `/api/music/sc-hls/${scId}/playlist.m3u8`,
        source: 'soundcloud',
        isFullTrack: true,
        lyrics: '',
        hypeCount: Math.min(9500, Math.max(150, Math.round(Number(r.likes_count || 300) / 10))),
        likesCount: Math.min(4500, Math.max(50, Math.round(Number(r.likes_count || 120) / 25))),
        year: r.created_at ? new Date(r.created_at).getFullYear() : 2025,
        isLiked: false,
      });
    }
    return tracks;
  } catch {
    return [];
  }
}

// =========================================================================
// JioSaavn Studio Full-Length Audio Provider (320kbps aac.saavncdn.com)
// =========================================================================
function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function resolveSaavnStreamUrl(encryptedMediaUrl: string): Promise<string> {
  try {
    const authUrl = `https://www.jiosaavn.com/api.php?__call=song.generateAuthToken&url=${encodeURIComponent(
      encryptedMediaUrl
    )}&bitrate=320&api_version=4&_format=json&ctx=web6dot0&_marker=0`;
    const res = await fetchWithTimeout(authUrl, 4500);
    if (!res.ok) return '';
    const data = await res.json();
    const rawUrl = String(data?.auth_url || '');
    if (!rawUrl) return '';
    return rawUrl.split('?')[0].replace('web.saavncdn.com', 'aac.saavncdn.com');
  } catch {
    return '';
  }
}

async function searchJioSaavn(query: string, limit = 6): Promise<Track[]> {
  try {
    const url = `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&cc=in&includeMetaTags=1&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetchWithTimeout(url, 5500);
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results.slice(0, limit) : [];

    const resolved = await Promise.all(
      results.map(async (r: any) => {
        if (!r.encrypted_media_url || !r.song) return null;
        const durSec = Number(r.duration || 0);
        if (durSec < 45) return null;
        const streamUrl = await resolveSaavnStreamUrl(r.encrypted_media_url);
        if (!streamUrl) return null;

        const art = typeof r.image === 'string' ? r.image.replace('150x150', '500x500') : '';
        return {
          id: `saavn-${r.id}`,
          title: decodeHtmlEntities(String(r.song)),
          artist: decodeHtmlEntities(String(r.primary_artists || r.singers || 'Studio Artist')),
          album: decodeHtmlEntities(String(r.album || 'Studio Single')),
          genre: String(r.language || 'Global Studio').replace(/^[a-z]/, (c) => c.toUpperCase()),
          duration: formatDuration(durSec),
          durationSeconds: durSec,
          coverUrl: art,
          audioUrl: streamUrl,
          source: 'jiosaavn' as const,
          isFullTrack: true,
          lyrics: '',
          hypeCount: Math.min(8800, Math.max(220, Math.round(Number(r.play_count || 50000) / 400))),
          likesCount: Math.min(4200, Math.max(90, Math.round(Number(r.play_count || 20000) / 900))),
          year: Number(r.year) || 2025,
          isLiked: false,
        } as Track;
      })
    );

    return resolved.filter((t): t is Track => t !== null);
  } catch {
    return [];
  }
}

async function searchItunes(query: string, limit = 12): Promise<Track[]> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    return results
      .filter((r: any) => r.previewUrl && r.trackName)
      .map((r: any) => {
        const durSec = Math.round((r.trackTimeMillis || 180000) / 1000);
        const hiResArt =
          typeof r.artworkUrl100 === 'string' ? r.artworkUrl100.replace('100x100bb', '600x600bb') : '';
        return {
          id: `itunes-${r.trackId}`,
          title: r.trackName,
          artist: r.artistName || 'Unknown Artist',
          album: r.collectionName || 'Single',
          genre: r.primaryGenreName || 'Global Music',
          duration: formatDuration(durSec),
          durationSeconds: durSec,
          coverUrl: hiResArt,
          audioUrl: r.previewUrl,
          source: 'itunes' as const,
          isFullTrack: false,
          lyrics: '',
          hypeCount: Math.floor(180 + (Number(r.trackId || 100) % 900)),
          likesCount: Math.floor(60 + (Number(r.trackId || 100) % 350)),
          year: r.releaseDate ? new Date(r.releaseDate).getFullYear() : 2025,
          isLiked: false,
        };
      });
  } catch {
    return [];
  }
}

async function searchDeezer(query: string, limit = 12): Promise<Track[]> {
  try {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=${limit}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.data) ? data.data : [];
    return results
      .filter((r: any) => r.preview && r.title)
      .map((r: any) => {
        const durSec = Number(r.duration || 180);
        return {
          id: `deezer-${r.id}`,
          title: r.title_short || r.title,
          artist: r.artist?.name || 'Unknown Artist',
          album: r.album?.title || 'Single',
          genre: 'Global Streaming',
          duration: formatDuration(durSec),
          durationSeconds: durSec,
          coverUrl: r.album?.cover_big || r.album?.cover_medium || '',
          audioUrl: r.preview,
          source: 'deezer' as const,
          isFullTrack: false,
          lyrics: '',
          hypeCount: Math.min(4800, Math.max(120, Math.round((r.rank || 100000) / 300))),
          likesCount: Math.min(2400, Math.max(40, Math.round((r.rank || 50000) / 700))),
          year: 2025,
          isLiked: false,
        };
      });
  } catch {
    return [];
  }
}

async function searchAudius(query: string, limit = 8): Promise<Track[]> {
  try {
    const url = `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=GlobalBeat`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data?.data) ? data.data.slice(0, limit) : [];
    return results
      .filter((r: any) => r.id && r.title)
      .map((r: any) => {
        const durSec = Number(r.duration || 200);
        return {
          id: `audius-${r.id}`,
          title: r.title,
          artist: r.user?.name || r.user?.handle || 'Independent Artist',
          album: r.genre ? `${r.genre} Sessions` : 'Audius Stream',
          genre: r.genre || 'Independent',
          duration: formatDuration(durSec),
          durationSeconds: durSec,
          coverUrl: r.artwork?.['480x480'] || r.artwork?.['150x150'] || '',
          audioUrl: `https://discoveryprovider.audius.co/v1/tracks/${r.id}/stream?app_name=GlobalBeat`,
          source: 'audius' as const,
          isFullTrack: true,
          lyrics: '',
          hypeCount: Math.max(100, Number(r.favorite_count || r.play_count || 250)),
          likesCount: Math.max(30, Number(r.favorite_count || 80)),
          year: r.release_date ? new Date(r.release_date).getFullYear() : 2025,
          isLiked: false,
        };
      });
  } catch {
    return [];
  }
}

async function searchYouTubeTracks(query: string, limit = 8): Promise<Track[]> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' song')}`;
    const res = await fetchWithTimeout(url, 6000);
    if (!res.ok) return [];
    const html = await res.text();
    const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if (!m) return [];
    const data = JSON.parse(m[1]);
    const contents =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
        ?.contents?.[0]?.itemSectionRenderer?.contents || [];

    const tracks: Track[] = [];
    for (const item of contents) {
      const v = item?.videoRenderer;
      if (!v || !v.videoId) continue;
      const rawTitle = v.title?.runs?.[0]?.text || '';
      const channel = v.ownerText?.runs?.[0]?.text || 'YouTube Music';
      const durLabel = v.lengthText?.simpleText || '';
      const durSec = parseDurationSeconds(durLabel);
      if (!rawTitle || durSec <= 0 || durSec > 3600) continue;

      const thumbs = v.thumbnail?.thumbnails || [];
      const coverUrl = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;

      tracks.push({
        id: `yt-${v.videoId}`,
        title: rawTitle,
        artist: channel.replace(/ - Topic$/i, ''),
        album: 'Full-Length Stream',
        genre: 'Global Streaming',
        duration: durLabel,
        durationSeconds: durSec,
        coverUrl,
        audioUrl: '',
        youtubeId: v.videoId,
        source: 'youtube',
        isFullTrack: true,
        lyrics: '',
        hypeCount: 420 + tracks.length * 47,
        likesCount: 160 + tracks.length * 19,
        year: 2026,
        isLiked: false,
      });
      if (tracks.length >= limit) break;
    }
    return tracks;
  } catch {
    return [];
  }
}

async function scrapeYouTubeVideoId(query: string): Promise<{ videoId: string; alternativeIds: string[]; title: string } | null> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' song')}`;
    const res = await fetchWithTimeout(url, 5500);
    if (!res.ok) return null;
    const html = await res.text();
    const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1]);
    const uniqueIds = Array.from(new Set(matches)).slice(0, 5);
    if (uniqueIds.length === 0) return null;
    return { videoId: uniqueIds[0], alternativeIds: uniqueIds.slice(1), title: query };
  } catch {
    return null;
  }
}

// =========================================================================
// SoundCloud HLS Proxy Endpoints (Full-Length Native HTML5 Audio Support)
// =========================================================================
const ALLOWED_SC_HOST_SUFFIXES = ['.soundcloud.cloud', '.sndcdn.com', '.soundcloud.com'];

function isAllowedSoundCloudHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return ALLOWED_SC_HOST_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

app.get('/api/music/sc-hls/:id/playlist.m3u8', async (req, res) => {
  try {
    const scId = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!scId) return res.status(400).send('Invalid track id');

    let clientId = await getSoundCloudClientId();
    let transUrl = scTranscodingMap.get(scId);

    if (!transUrl) {
      const trackRes = await fetchWithTimeout(
        `https://api-v2.soundcloud.com/tracks/${scId}?client_id=${clientId}`,
        5000
      );
      if (trackRes.ok) {
        const trackJson = await trackRes.json();
        const trans = Array.isArray(trackJson?.media?.transcodings) ? trackJson.media.transcodings : [];
        const hls =
          trans.find((t: any) => t.format?.protocol === 'hls' && String(t.preset || '').includes('aac')) ||
          trans.find((t: any) => t.format?.protocol === 'hls');
        if (hls?.url) {
          transUrl = hls.url;
          scTranscodingMap.set(scId, hls.url);
        }
      }
    }

    if (!transUrl) return res.status(404).send('Track stream unavailable');

    let signRes = await fetchWithTimeout(`${transUrl}?client_id=${clientId}`, 5000);
    if (signRes.status === 401 || signRes.status === 403) {
      clientId = await getSoundCloudClientId(true);
      signRes = await fetchWithTimeout(`${transUrl}?client_id=${clientId}`, 5000);
    }
    if (!signRes.ok) return res.status(502).send('Failed to authorize stream');

    const signJson = await signRes.json();
    const m3u8Url = String(signJson?.url || '');
    if (!m3u8Url) return res.status(404).send('Playlist URL missing');

    const playlistRes = await fetchWithTimeout(m3u8Url, 5000);
    if (!playlistRes.ok) return res.status(502).send('Failed to load playlist');
    const rawM3u8 = await playlistRes.text();

    // Rewrite segment and EXT-X-MAP URIs through our local proxy to avoid CDN CORS blocks
    const rewritten = rawM3u8
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (trimmed.includes('URI="https://')) {
          return line.replace(/URI="(https:\/\/[^"]+)"/g, (_, uri) => {
            return `URI="/api/music/sc-seg?u=${encodeURIComponent(uri)}"`;
          });
        }
        if (trimmed.startsWith('https://')) {
          return `/api/music/sc-seg?u=${encodeURIComponent(trimmed)}`;
        }
        return line;
      })
      .join('\n');

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'no-store');
    res.send(rewritten);
  } catch (err: any) {
    res.status(500).send(err.message || 'HLS playlist error');
  }
});

app.get('/api/music/sc-seg', async (req, res) => {
  try {
    const raw = String(req.query.u || '');
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || !isAllowedSoundCloudHost(parsed.hostname)) {
      return res.status(403).send('Forbidden segment host');
    }
    const segRes = await fetchWithTimeout(parsed.toString(), 8000);
    if (!segRes.ok) return res.status(segRes.status).send('Segment fetch failed');

    const ct = segRes.headers.get('content-type') || 'audio/mp4';
    res.setHeader('Content-Type', ct);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const buf = Buffer.from(await segRes.arrayBuffer());
    res.send(buf);
  } catch {
    res.status(400).send('Invalid segment request');
  }
});

// =========================================================================
// Offline Download Endpoints (Single Playable Audio & Cover Blob for IndexedDB)
// =========================================================================
const ALLOWED_AUDIO_DOWNLOAD_HOSTS = [
  '.saavncdn.com',
  '.audius.co',
  'www.soundhelix.com',
  'soundhelix.com',
  'audio-ssl.itunes.apple.com',
  '.dzcdn.net',
  '.sndcdn.com',
  '.soundcloud.cloud',
  '.mzstatic.com',
];

const ALLOWED_IMAGE_DOWNLOAD_HOSTS = [
  '.saavncdn.com',
  '.mzstatic.com',
  '.dzcdn.net',
  '.sndcdn.com',
  '.audius.co',
  '.ytimg.com',
  '.ggpht.com',
];

function isAllowedHostSuffix(hostname: string, suffixes: string[]): boolean {
  const lower = hostname.toLowerCase();
  return suffixes.some((s) => (s.startsWith('.') ? lower.endsWith(s) || lower === s.slice(1) : lower === s));
}

async function resolveSignedSoundCloudM3u8(scId: string): Promise<string | null> {
  let clientId = await getSoundCloudClientId();
  let transUrl = scTranscodingMap.get(scId);

  if (!transUrl) {
    const trackRes = await fetchWithTimeout(
      `https://api-v2.soundcloud.com/tracks/${scId}?client_id=${clientId}`,
      5000
    );
    if (trackRes.ok) {
      const trackJson = await trackRes.json();
      const trans = Array.isArray(trackJson?.media?.transcodings) ? trackJson.media.transcodings : [];
      const hls =
        trans.find((t: any) => t.format?.protocol === 'hls' && String(t.preset || '').includes('aac')) ||
        trans.find((t: any) => t.format?.protocol === 'hls');
      if (hls?.url) {
        transUrl = hls.url;
        scTranscodingMap.set(scId, hls.url);
      }
    }
  }

  if (!transUrl) return null;

  let signRes = await fetchWithTimeout(`${transUrl}?client_id=${clientId}`, 5000);
  if (signRes.status === 401 || signRes.status === 403) {
    clientId = await getSoundCloudClientId(true);
    signRes = await fetchWithTimeout(`${transUrl}?client_id=${clientId}`, 5000);
  }
  if (!signRes.ok) return null;

  const signJson = await signRes.json();
  return String(signJson?.url || '') || null;
}

app.get('/api/music/download', async (req, res) => {
  try {
    const rawUrl = String(req.query.url || '').trim();
    const scMatch = rawUrl.match(/^\/api\/music\/sc-hls\/([a-zA-Z0-9_-]+)\/playlist\.m3u8$/);
    const scId = String(req.query.scId || (scMatch ? scMatch[1] : '')).replace(/[^a-zA-Z0-9_-]/g, '');

    if (scId) {
      const m3u8Url = await resolveSignedSoundCloudM3u8(scId);
      if (!m3u8Url) {
        return res.status(404).json({ error: 'SoundCloud stream unavailable for offline download' });
      }
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');

      const ff = spawn('ffmpeg', [
        '-loglevel',
        'error',
        '-i',
        m3u8Url,
        '-vn',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '128k',
        '-f',
        'mp3',
        'pipe:1',
      ]);

      req.on('close', () => {
        if (!ff.killed) ff.kill('SIGKILL');
      });

      ff.stdout.pipe(res);
      ff.on('error', () => {
        if (!res.headersSent) res.status(500).json({ error: 'Offline transcoding failed' });
      });
      return;
    }

    if (!rawUrl) {
      return res.status(400).json({ error: 'Missing url parameter' });
    }

    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !isAllowedHostSuffix(parsed.hostname, ALLOWED_AUDIO_DOWNLOAD_HOSTS)) {
      return res.status(403).json({ error: 'Host not permitted for offline audio download' });
    }

    const upstream = await fetch(parsed.toString(), { headers: FETCH_HEADERS });
    if (!upstream.ok || !upstream.body) {
      return res.status(upstream.status || 502).json({ error: 'Failed to fetch audio file' });
    }

    const ct = upstream.headers.get('content-type') || 'audio/mp4';
    const cl = upstream.headers.get('content-length');
    res.setHeader('Content-Type', ct);
    if (cl) res.setHeader('Content-Length', cl);
    res.setHeader('Cache-Control', 'no-store');

    const reader = upstream.body.getReader();
    req.on('close', () => {
      reader.cancel().catch(() => {});
    });

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (err: any) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || 'Download failed' });
    }
  }
});

app.get('/api/music/download-cover', async (req, res) => {
  try {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) return res.status(400).send('Missing url');
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !isAllowedHostSuffix(parsed.hostname, ALLOWED_IMAGE_DOWNLOAD_HOSTS)) {
      return res.status(403).send('Forbidden image host');
    }
    const imgRes = await fetchWithTimeout(parsed.toString(), 5000);
    if (!imgRes.ok) return res.status(imgRes.status).send('Image unavailable');
    res.setHeader('Content-Type', imgRes.headers.get('content-type') || 'image/jpeg');
    res.send(Buffer.from(await imgRes.arrayBuffer()));
  } catch {
    res.status(400).send('Invalid cover request');
  }
});

// =========================================================================
// On-Demand Full-Length Audio Resolver (Converts any 30s preview or YT track to full audio)
// =========================================================================
function scoreTrackMatch(candidate: Track, targetTitle: string, targetArtist: string): number {
  const cleanTarget = targetTitle.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, ' ').trim();
  const cleanCandidate = candidate.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, ' ').trim();

  if (cleanTarget === cleanCandidate) return 1.5;

  const targetTokens = cleanTarget.split(/\s+/).filter((w) => w.length >= 2);
  if (targetTokens.length === 0) return 0;

  let titleHits = 0;
  for (const tok of targetTokens) {
    if (cleanCandidate.includes(tok)) titleHits++;
  }
  const titleRatio = titleHits / targetTokens.length;

  // Title must match at least 65% of words to even be considered a candidate!
  if (titleRatio < 0.65) return 0;

  let artistBonus = 0;
  if (targetArtist) {
    const cleanArtist = targetArtist.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, ' ').trim();
    const candidateArtist = candidate.artist.toLowerCase();
    const artistTokens = cleanArtist.split(/\s+/).filter((w) => w.length >= 2);
    if (artistTokens.some((tok) => candidateArtist.includes(tok))) {
      artistBonus = 0.35;
    }
  }

  const sourceBonus = candidate.source === 'jiosaavn' ? 0.1 : 0.05;
  return titleRatio + artistBonus + sourceBonus;
}

app.get('/api/music/full-audio', async (req, res) => {
  try {
    const rawQ = String(req.query.q || '').trim();
    const title = String(req.query.title || '').trim();
    const artist = String(req.query.artist || '').trim();
    const cleaned = title && artist ? cleanLyricsQuery(title, artist) : { title: rawQ, artist: '' };
    const searchQ = [cleaned.artist, cleaned.title].filter(Boolean).join(' ').trim() || rawQ;

    if (!searchQ) {
      return res.status(400).json({ error: 'Missing query parameter' });
    }

    const titleOnly = cleaned.title;
    const [saavnHits1, saavnHits2, scHits, audiusHits] = await Promise.all([
      searchJioSaavn(searchQ, 5),
      titleOnly && titleOnly !== searchQ ? searchJioSaavn(titleOnly, 5) : Promise.resolve([]),
      searchSoundCloud(searchQ, 6),
      searchAudius(searchQ, 3),
    ]);

    const candidates = deduplicateTracks([
      ...saavnHits1,
      ...saavnHits2,
      ...scHits,
      ...audiusHits,
    ]).filter((t) => t.isFullTrack && Boolean(t.audioUrl));

    if (candidates.length === 0) {
      return res.status(404).json({ error: 'No full-length audio stream found' });
    }

    const scored = candidates
      .map((c) => ({ track: c, score: scoreTrackMatch(c, cleaned.title || rawQ, cleaned.artist) }))
      .filter((item) => item.score >= 0.65)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      return res.status(404).json({ error: 'No verified audio stream matched this song title' });
    }

    const best = scored[0].track;

    res.json({
      audioUrl: best.audioUrl,
      durationSeconds: best.durationSeconds || 0,
      duration: best.duration,
      isFullTrack: true,
      source: best.source,
      coverUrl: best.coverUrl,
      verifiedTitle: best.title,
      verifiedArtist: best.artist,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Full audio resolution failed' });
  }
});

// =========================================================================
// Multi-Source Global Music Search Engine
// =========================================================================
app.get('/api/music/search', async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    const source = String(req.query.source || 'all').toLowerCase();

    if (!query) {
      return res.json({ tracks: [], youtubeMatch: null });
    }

    const tasks: Promise<Track[]>[] = [];
    if (source === 'all' || source === 'jiosaavn') tasks.push(searchJioSaavn(query, 6));
    if (source === 'all' || source === 'soundcloud') tasks.push(searchSoundCloud(query, 8));
    if (source === 'all' || source === 'youtube') tasks.push(searchYouTubeTracks(query, 8));
    if (source === 'all' || source === 'audius') tasks.push(searchAudius(query, 6));
    if (source === 'all' || source === 'itunes') tasks.push(searchItunes(query, 8));
    if (source === 'all' || source === 'deezer') tasks.push(searchDeezer(query, 8));

    const [trackArrays, ytMatch] = await Promise.all([
      Promise.all(tasks),
      scrapeYouTubeVideoId(query),
    ]);

    const merged = deduplicateTracks(trackArrays.flat());

    // Ensure the top matches carry both full-length audio and a Video ID when available
    if (ytMatch && merged.length > 0 && !merged[0].youtubeId) {
      merged[0] = { ...merged[0], youtubeId: ytMatch.videoId };
    }

    res.json({ tracks: merged, youtubeMatch: ytMatch });
  } catch (error: any) {
    console.error('Global Search Error:', error);
    res.status(500).json({ error: error.message || 'Search failed' });
  }
});

// Resolve YouTube full-track stream videoId for Video Mode on demand
app.get('/api/music/youtube', async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) {
      return res.status(400).json({ error: 'Missing query parameter q' });
    }
    const ytMatch = await scrapeYouTubeVideoId(query);
    if (!ytMatch) {
      return res.status(404).json({ error: 'No YouTube stream found for this track' });
    }
    res.json(ytMatch);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'YouTube resolver failed' });
  }
});

// Live global & country charts
app.get('/api/music/charts', async (req, res) => {
  try {
    const country = String(req.query.country || 'global').toLowerCase();

    if (country === 'global') {
      const chartRes = await fetchWithTimeout('https://api.deezer.com/chart/0/tracks?limit=20');
      if (chartRes.ok) {
        const data = await chartRes.json();
        const items = Array.isArray(data?.data) ? data.data : [];
        const tracks: Track[] = items
          .filter((r: any) => r.preview && r.title)
          .map((r: any, idx: number) => ({
            id: `chart-deezer-${r.id}`,
            title: r.title_short || r.title,
            artist: r.artist?.name || 'Global Artist',
            album: r.album?.title || 'Global Top Chart',
            genre: 'Global Top 50',
            duration: formatDuration(Number(r.duration || 195)),
            durationSeconds: Number(r.duration || 195),
            coverUrl: r.album?.cover_medium || r.album?.cover_big || '',
            audioUrl: r.preview,
            source: 'deezer' as const,
            isFullTrack: false,
            lyrics: '',
            hypeCount: Math.max(500, 6200 - idx * 240),
            likesCount: Math.max(200, 3100 - idx * 110),
            year: 2026,
            isLiked: false,
          }));
        return res.json({ tracks });
      }
    }

    const countryQueries: Record<string, string> = {
      bd: 'Coke Studio Bangla Tahsan Pritom Hasan',
      in: 'Arijit Singh Bollywood Hits 2026',
      us: 'Billboard Hot 100 Pop Hits',
      gb: 'UK Top 40 Indie Pop',
      kr: 'K-Pop BTS NewJeans Stray Kids',
    };
    const q = countryQueries[country] || 'Top Hits 2026';
    const [saavnTracks, itunesTracks, deezerTracks] = await Promise.all([
      searchJioSaavn(q, 8),
      searchItunes(q, 8),
      searchDeezer(q, 6),
    ]);
    res.json({ tracks: deduplicateTracks([...saavnTracks, ...itunesTracks, ...deezerTracks]) });
  } catch (error: any) {
    console.error('Charts Error:', error);
    res.status(500).json({ error: error.message || 'Failed to load global charts' });
  }
});

// Live lyrics lookup with clean YouTube title stripping
app.get('/api/music/lyrics', async (req, res) => {
  try {
    const rawArtist = String(req.query.artist || '').trim();
    const rawTitle = String(req.query.title || '').trim();
    if (!rawArtist || !rawTitle) {
      return res.json({ lyrics: '' });
    }
    const cleaned = cleanLyricsQuery(rawTitle, rawArtist);
    const url = `https://api.lyrics.ovh/v1/${encodeURIComponent(cleaned.artist)}/${encodeURIComponent(
      cleaned.title
    )}`;
    const lyricsRes = await fetchWithTimeout(url, 3500);
    if (!lyricsRes.ok) {
      return res.json({ lyrics: '' });
    }
    const data = await lyricsRes.json();
    res.json({ lyrics: typeof data?.lyrics === 'string' ? data.lyrics.trim() : '' });
  } catch {
    res.json({ lyrics: '' });
  }
});

// Gemini AI DJ Curator with full-length audio stream enrichment
app.post('/api/ai-dj', async (req, res) => {
  try {
    const { prompt, mood } = req.body;
    if (!ai) {
      return res.status(400).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const rawText = await generateWithModelFallback(
      `You are GlobalBeat AI Music Curator. Recommend 6 real, well-known songs matching the user request: "${prompt}" and mood: "${mood}". Return real existing song titles and real artist names so our streaming engine can find and play them.`,
      {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            artist: { type: Type.STRING },
            genre: { type: Type.STRING },
            reason: { type: Type.STRING },
          },
          required: ['title', 'artist', 'genre'],
        },
      }
    );

    const suggestions: Array<{ title: string; artist: string; genre: string }> = JSON.parse(rawText);

    const enriched = await Promise.all(
      suggestions.slice(0, 6).map(async (item, idx) => {
        const q = `${item.title} ${item.artist}`;
        const [saavnHits, scHits, itunesHits] = await Promise.all([
          searchJioSaavn(q, 2),
          searchSoundCloud(q, 2),
          searchItunes(q, 2),
        ]);
        const match = saavnHits[0] || scHits[0] || itunesHits[0];
        if (match) {
          return {
            ...match,
            id: `ai-track-${Date.now()}-${idx}`,
            genre: item.genre || match.genre,
          };
        }
        return null;
      })
    );

    const playableTracks = enriched.filter((t): t is Track => t !== null);
    res.json({ tracks: playableTracks });
  } catch (error: any) {
    console.error('AI DJ Error:', error);
    res.status(500).json({ error: parseGeminiErrorMessage(error?.message || 'Failed to generate AI DJ playlist') });
  }
});

// Live Creator / Artist Search Directory (for Sign Up & Taste Customization)
app.get('/api/music/creators', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.json({ creators: [] });
    }

    const [itunesRes, saavnTracks, scTracks] = await Promise.all([
      fetchWithTimeout(
        `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=musicArtist&limit=6`,
        4500
      )
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .catch(() => ({ results: [] })),
      searchJioSaavn(q, 4),
      searchSoundCloud(q, 4),
    ]);

    const seen = new Set<string>();
    const creators: Array<{
      id: string;
      name: string;
      genre: string;
      region: string;
      tagline: string;
      avatarUrl?: string;
    }> = [];

    const pushCreator = (name: string, genre: string, region: string, tagline: string, avatarUrl?: string) => {
      const cleanName = name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) return;
      seen.add(key);
      creators.push({
        id: `live-cr-${key.replace(/[^a-z0-9]+/g, '-')}`,
        name: cleanName,
        genre: genre || 'Global Music',
        region: region || 'Global',
        tagline,
        avatarUrl,
      });
    };

    const itunesArtists = Array.isArray(itunesRes?.results) ? itunesRes.results : [];
    for (const a of itunesArtists) {
      if (a.artistName) {
        pushCreator(
          String(a.artistName),
          String(a.primaryGenreName || 'Global Music'),
          'Global Catalog',
          'Verified streaming artist'
        );
      }
    }

    for (const t of [...saavnTracks, ...scTracks]) {
      const primary = t.artist.split(',')[0]?.trim() || t.artist;
      pushCreator(primary, t.genre || 'Streaming Artist', 'Global Stream', `Known for "${t.title}"`, t.coverUrl);
    }

    res.json({ creators: creators.slice(0, 12) });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Creator search failed', creators: [] });
  }
});

// Personalized Home Feed Builder based on User's Selected Creators & Categories
app.get('/api/music/for-you', async (req, res) => {
  try {
    const rawQueries = String(req.query.queries || '').trim();
    const queryList = rawQueries
      ? rawQueries
          .split('||')
          .map((q) => q.trim())
          .filter(Boolean)
          .slice(0, 4)
      : ['Global Top Hits 2026', 'Coke Studio Bangla'];

    const perQuery = await Promise.all(
      queryList.map(async (q) => {
        const [saavn, sc, itunes] = await Promise.all([
          searchJioSaavn(q, 3),
          searchSoundCloud(q, 3),
          searchItunes(q, 3),
        ]);
        return [...saavn, ...sc, ...itunes];
      })
    );

    const tracks = deduplicateTracks(perQuery.flat()).slice(0, 18);
    res.json({ tracks });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to build personalized feed', tracks: [] });
  }
});

// Expression / Memory / Remembered-Lyric Song Search powered by Gemini + Live Stream Enrichment
app.post('/api/music/expression-search', async (req, res) => {
  try {
    const description = String(req.body?.description || '').trim();
    const cues = Array.isArray(req.body?.cues)
      ? req.body.cues.map((c: any) => String(c).trim()).filter(Boolean)
      : [];

    if (description.length < 3 && cues.length === 0) {
      return res.status(400).json({
        error: 'Please describe how the song felt, how it started, or a few remembered words.',
      });
    }

    if (!ai) {
      return res.status(400).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to use Memory & Feeling Search.',
      });
    }

    const cueBlock = cues.length > 0 ? `Memory & Sonic Cues: ${cues.join(', ')}.` : '';
    const promptText = `You are a world-class music detective who recognizes songs across English, Bengali (Bangla/Banglish), Hindi, Korean, and global catalogs from vague listener memories.
Listener memory / feeling / remembered opening or lyric lines: "${description}"
${cueBlock}

Identify up to 6 real, existing songs that best match this memory, opening feel, partial lyric, or emotional description.
For each match return:
- title: exact song title
- artist: primary artist name
- genre: concise genre label
- matchedLyric: an authentic memorable line or opening lyric/hook phrase from that song (or concise description of its opening if instrumental)
- matchReason: 1 short sentence explaining why this matches the listener's remembered feeling or words
- vibeTag: 2-3 word mood label`;

    let candidates: Array<{
      title: string;
      artist: string;
      genre: string;
      matchedLyric: string;
      matchReason: string;
      vibeTag: string;
    }> = [];
    let geminiUnavailableReason: string | null = null;

    try {
      const rawText = await generateWithModelFallback(promptText, {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            artist: { type: Type.STRING },
            genre: { type: Type.STRING },
            matchedLyric: { type: Type.STRING },
            matchReason: { type: Type.STRING },
            vibeTag: { type: Type.STRING },
          },
          required: ['title', 'artist', 'genre', 'matchedLyric', 'matchReason', 'vibeTag'],
        },
      });
      candidates = JSON.parse(rawText);
    } catch (aiErr: any) {
      geminiUnavailableReason = parseGeminiErrorMessage(aiErr?.message || '');
    }

    if (candidates.length > 0) {
      const enriched = await Promise.all(
        candidates.slice(0, 6).map(async (item, idx) => {
          const q = `${item.title} ${item.artist}`;
          const [saavnHits, scHits, itunesHits] = await Promise.all([
            searchJioSaavn(q, 2),
            searchSoundCloud(q, 2),
            searchItunes(q, 2),
          ]);
          let match = saavnHits[0] || scHits[0] || itunesHits[0];
          if (!match) {
            const ytHits = await searchYouTubeTracks(q, 1);
            match = ytHits[0];
          }
          if (!match) return null;
          return {
            track: {
              ...match,
              id: `expr-${Date.now()}-${idx}-${match.id}`,
              genre: item.genre || match.genre,
            },
            matchedLyric: item.matchedLyric,
            matchReason: item.matchReason,
            vibeTag: item.vibeTag,
          };
        })
      );

      const matches = enriched.filter((m): m is NonNullable<typeof m> => m !== null);
      return res.json({ matches });
    }

    // Resilient catalog & lyric-phrase search when Gemini models experience temporary 503 spikes
    const keywordQuery = extractExpressionSearchQuery(description, cues);
    const [saavnFallback, scFallback, itunesFallback] = await Promise.all([
      searchJioSaavn(keywordQuery, 4),
      searchSoundCloud(keywordQuery, 4),
      searchItunes(keywordQuery, 4),
    ]);
    const fallbackTracks = deduplicateTracks([...saavnFallback, ...scFallback, ...itunesFallback]).slice(0, 6);

    if (fallbackTracks.length === 0) {
      return res.status(503).json({
        error: geminiUnavailableReason || 'Memory & Feeling search is busy right now. Please try again in a moment.',
      });
    }

    const fallbackMatches = fallbackTracks.map((track, idx) => ({
      track: {
        ...track,
        id: `expr-kw-${Date.now()}-${idx}-${track.id}`,
      },
      matchedLyric: keywordQuery,
      matchReason: `Matched directly from global audio catalogs using your remembered words and cues (${cues[0] || track.genre}).`,
      vibeTag: cues[0] || track.genre || 'Memory Match',
    }));

    return res.json({ matches: fallbackMatches });
  } catch (error: any) {
    console.error('Expression Search Error:', error);
    res.status(500).json({ error: parseGeminiErrorMessage(error?.message || 'Memory & Feeling search failed') });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve('dist');

  if (isProd && fs.existsSync(path.join(distPath, 'index.html'))) {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
