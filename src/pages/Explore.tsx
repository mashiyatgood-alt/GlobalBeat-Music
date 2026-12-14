import React, { useEffect, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import { Globe, Flame, Loader2, RefreshCw } from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { formatCompactCount, sortTracksByHype } from '../utils/musicLogic';

function formatClockTime(ts: number | null): string {
  if (!ts) return 'Just now';
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return 'Just now';
  }
}

export const Explore: React.FC = () => {
  const {
    tracks,
    chartTracks,
    isLoadingCharts,
    chartsUpdatedAt,
    chartsSourceLabel,
    loadGlobalCharts,
    hypeLeaderboard,
    isLoadingHype,
    hypeStats,
    loadHypeLeaderboard,
  } = useMusic();

  const [region, setRegion] = useState('global');
  const [mode, setMode] = useState<'charts' | 'hype'>('charts');
  const [isRefreshingNow, setIsRefreshingNow] = useState(false);

  useEffect(() => {
    loadGlobalCharts(region);
  }, [region]);

  useEffect(() => {
    if (mode === 'hype') {
      loadHypeLeaderboard({ silent: hypeLeaderboard.length > 0 });
    }
  }, [mode]);

  // Continuous live polling while visible on Explore
  useEffect(() => {
    const intervalMs = mode === 'hype' ? 15_000 : 60_000;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (mode === 'hype') {
        loadHypeLeaderboard({ silent: true });
      } else {
        loadGlobalCharts(region, { silent: true });
      }
    }, intervalMs);

    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        if (mode === 'hype') {
          loadHypeLeaderboard({ silent: true });
        } else {
          loadGlobalCharts(region, { silent: true });
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [mode, region]);

  const handleManualSync = async () => {
    if (isRefreshingNow) return;
    setIsRefreshingNow(true);
    try {
      if (mode === 'hype') {
        await loadHypeLeaderboard({ silent: true, refresh: true });
      } else {
        await loadGlobalCharts(region, { silent: false, force: true });
      }
    } finally {
      setIsRefreshingNow(false);
    }
  };

  const regions = [
    { id: 'global', label: 'Global Top' },
    { id: 'bd', label: 'Bangladesh' },
    { id: 'in', label: 'India' },
    { id: 'us', label: 'United States' },
    { id: 'gb', label: 'United Kingdom' },
    { id: 'kr', label: 'South Korea' },
  ];

  const communityHypeList = hypeLeaderboard.length > 0 ? hypeLeaderboard : sortTracksByHype(tracks);
  const displayList = mode === 'charts' ? chartTracks : communityHypeList;
  const activeUpdatedAt = mode === 'charts' ? chartsUpdatedAt : hypeStats.updatedAt;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F5F4F0]">
            Global Charts &amp; Hype Leaderboard
          </h1>
          <p className="text-xs md:text-sm text-[#9E9EA9] mt-1">
            Continuously updated live charts by region and real-time community listener hype
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#131318] border border-white/[0.08] rounded-xl">
          <button
            type="button"
            onClick={() => setMode('charts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'charts' ? 'bg-white text-black' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Regional Charts</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('hype')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'hype' ? 'bg-[#FF3358] text-white' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Community Hype</span>
          </button>
        </div>
      </div>

      {mode === 'charts' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {regions.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRegion(r.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                region === r.id
                  ? 'bg-[#FF3358] text-white'
                  : 'bg-[#131318] text-[#9E9EA9] hover:text-white border border-white/[0.07]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      {/* Clean live data attribution & freshness row */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#121217] border border-white/[0.07] text-xs text-[#9E9EA9]">
        <div className="min-w-0 truncate">
          {mode === 'charts' ? (
            <span>{chartsSourceLabel}</span>
          ) : (
            <span>
              Shared listener leaderboard ·{' '}
              <span className="text-[#E5E4DF] font-medium tabular-nums">
                {formatCompactCount(hypeStats.totalSignals)}
              </span>{' '}
              live {hypeStats.totalSignals === 1 ? 'signal' : 'signals'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="tabular-nums text-[#7C7C88]">Updated {formatClockTime(activeUpdatedAt)}</span>
          <button
            type="button"
            onClick={handleManualSync}
            disabled={isRefreshingNow}
            className="text-xs font-semibold text-[#E5E4DF] hover:text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingNow ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {(mode === 'charts' && isLoadingCharts) || (mode === 'hype' && isLoadingHype && hypeLeaderboard.length === 0) ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 bg-[#121217] rounded-2xl border border-white/[0.07]">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF3358]" />
          <p className="text-xs text-[#9E9EA9]">
            {mode === 'charts' ? 'Loading live regional charts...' : 'Loading live community leaderboard...'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {displayList.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queueContext={displayList} />
          ))}
        </div>
      )}
    </div>
  );
};
