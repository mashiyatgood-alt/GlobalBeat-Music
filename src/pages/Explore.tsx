import React, { useEffect, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import { Globe, Flame, Loader2 } from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { sortTracksByHype } from '../utils/musicLogic';

export const Explore: React.FC = () => {
  const { tracks, chartTracks, isLoadingCharts, loadGlobalCharts } = useMusic();
  const [region, setRegion] = useState('global');
  const [mode, setMode] = useState<'charts' | 'hype'>('charts');

  useEffect(() => {
    loadGlobalCharts(region);
  }, [region]);

  const regions = [
    { id: 'global', label: 'Global Top' },
    { id: 'bd', label: 'Bangladesh' },
    { id: 'in', label: 'India' },
    { id: 'us', label: 'United States' },
    { id: 'gb', label: 'United Kingdom' },
    { id: 'kr', label: 'South Korea' },
  ];

  const communityHypeList = sortTracksByHype(tracks);
  const displayList = mode === 'charts' ? chartTracks : communityHypeList;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F5F4F0]">
            Global Charts &amp; Hype Leaderboard
          </h1>
          <p className="text-xs md:text-sm text-[#9E9EA9] mt-1">
            Live streaming charts by region alongside the most hyped community tracks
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

      {mode === 'charts' && isLoadingCharts ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 bg-[#121217] rounded-2xl border border-white/[0.07]">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF3358]" />
          <p className="text-xs text-[#9E9EA9]">Loading live charts...</p>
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
