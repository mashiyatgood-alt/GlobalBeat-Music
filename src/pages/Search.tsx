import React, { useEffect, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import {
  Search as SearchIcon,
  Music,
  Sparkles,
  Loader2,
  Globe,
  Brain,
  Quote,
} from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { filterTracks } from '../utils/musicLogic';
import { MEMORY_SEARCH_CUES } from '../data/tasteCatalog';

export const Search: React.FC<{ onOpenAIModal: () => void }> = ({ onOpenAIModal }) => {
  const {
    tracks,
    globalSearchResults,
    isSearchingGlobal,
    searchError,
    searchGlobalMusic,
    searchQueryInput,
    setSearchQueryInput,
    searchInitialMode,
    setSearchInitialMode,
    expressionResults,
    isSearchingExpression,
    expressionError,
    searchByExpression,
  } = useMusic();

  const [searchMode, setSearchMode] = useState<'title' | 'memory'>(searchInitialMode);
  const [sourceFilter, setSourceFilter] = useState<
    'all' | 'jiosaavn' | 'soundcloud' | 'youtube' | 'audius' | 'itunes' | 'deezer'
  >('all');
  const [hasSearched, setHasSearched] = useState(false);

  // Memory / Expression Search states
  const [memoryDescription, setMemoryDescription] = useState('');
  const [selectedCues, setSelectedCues] = useState<string[]>([]);
  const [hasSearchedMemory, setHasSearchedMemory] = useState(false);

  useEffect(() => {
    setSearchMode(searchInitialMode);
  }, [searchInitialMode]);

  const quickQueries = [
    'Artcell Oniket Prantor',
    'Arijit Singh',
    'Coke Studio Bangla',
    'The Weeknd',
    'Tahsan',
    'Lo-Fi Beats',
    'BTS',
    'Coldplay',
  ];

  const memoryExamples = [
    'একটা বাংলা গান যেটা বৃষ্টি আর একাকী রাত নিয়ে শুরু হয়, খুব নরম গিটার বাজনা...',
    'Slow acoustic guitar opening followed by emotional chorus about waiting in the rain',
    'গানের শুরুতে ছিল তুমি রবে নীরবে বা অনেক দিনের পুরনো প্রেমের স্মৃতি',
    '80s style nocturnal synth beat with falsetto vocals and city night drive mood',
  ];

  const sources: Array<{
    id: 'all' | 'jiosaavn' | 'soundcloud' | 'youtube' | 'audius' | 'itunes' | 'deezer';
    label: string;
  }> = [
    { id: 'all', label: 'All Global Sources' },
    { id: 'jiosaavn', label: 'Studio Audio (320kbps)' },
    { id: 'soundcloud', label: 'Full Audio (SoundCloud)' },
    { id: 'youtube', label: 'Video + Song (YouTube)' },
    { id: 'audius', label: 'Full Indie (Audius)' },
    { id: 'itunes', label: 'iTunes' },
  ];

  const handleModeSwitch = (nextMode: 'title' | 'memory') => {
    setSearchMode(nextMode);
    setSearchInitialMode(nextMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQueryInput.trim()) return;
    setHasSearched(true);
    await searchGlobalMusic(searchQueryInput, sourceFilter);
  };

  const handleQuickChip = async (q: string) => {
    setSearchQueryInput(q);
    setHasSearched(true);
    await searchGlobalMusic(q, sourceFilter);
  };

  const handleSourceSwitch = async (
    src: 'all' | 'jiosaavn' | 'soundcloud' | 'youtube' | 'audius' | 'itunes' | 'deezer'
  ) => {
    setSourceFilter(src);
    if (searchQueryInput.trim()) {
      setHasSearched(true);
      await searchGlobalMusic(searchQueryInput, src);
    }
  };

  const toggleMemoryCue = (cueLabel: string) => {
    setSelectedCues((prev) =>
      prev.includes(cueLabel) ? prev.filter((c) => c !== cueLabel) : [...prev, cueLabel]
    );
  };

  const handleMemorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearchedMemory(true);
    await searchByExpression(memoryDescription, selectedCues);
  };

  const handleMemoryExample = async (exampleText: string) => {
    setMemoryDescription(exampleText);
    setHasSearchedMemory(true);
    await searchByExpression(exampleText, selectedCues);
  };

  const localFallback = filterTracks(tracks, searchQueryInput, 'All');
  const displayTracks = globalSearchResults.length > 0 ? globalSearchResults : !hasSearched ? localFallback : [];
  const expressionTracksQueue = expressionResults.map((m) => m.track);

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-36">
      {/* Header & Search Mode Switcher */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F5F4F0]">
              {searchMode === 'memory' ? 'Memory & Feeling Song Finder' : 'Global Music Search Engine'}
            </h1>
            <p className="text-xs md:text-sm text-[#9E9EA9] mt-1">
              {searchMode === 'memory'
                ? 'Forgot the title or artist? Describe how the song felt, how it started, or a few lines you remember.'
                : 'Search any song, artist, or language across live internet catalogs and play immediately.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAIModal}
            className="bg-[#15151B] hover:bg-[#1E1E26] border border-white/[0.1] text-[#F5F4F0] font-medium px-4 py-2 rounded-xl flex items-center gap-2 text-xs whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF3358]" />
            <span>Ask AI DJ</span>
          </button>
        </div>

        {/* Dual-Mode Segmented Control */}
        <div className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 bg-[#131318] border border-white/[0.08] rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleModeSwitch('title')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              searchMode === 'title' ? 'bg-white text-black' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <SearchIcon className="w-3.5 h-3.5" />
            <span>Title &amp; Artist</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('memory')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              searchMode === 'memory' ? 'bg-[#FF3358] text-white' : 'text-[#9E9EA9] hover:text-white'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Memory &amp; Feeling</span>
          </button>
        </div>

        {/* MODE 1: STANDARD GLOBAL SEARCH */}
        {searchMode === 'title' && (
          <>
            <form onSubmit={handleSubmit} className="relative">
              <label htmlFor="page-global-search" className="sr-only">
                Search worldwide music
              </label>
              <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#73737E]" />
              <input
                id="page-global-search"
                type="search"
                value={searchQueryInput}
                onChange={(e) => setSearchQueryInput(e.target.value)}
                placeholder="Type any artist, track, or movie song (e.g. Tahsan, Arijit Singh, Taylor Swift)..."
                className="w-full bg-[#131318] border border-white/[0.1] rounded-xl pl-12 pr-28 py-3.5 text-sm md:text-base text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
              />
              <button
                type="submit"
                disabled={isSearchingGlobal}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-4 py-2 rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSearchingGlobal ? 'Searching...' : 'Search Web'}
              </button>
            </form>

            {/* Source Segmented Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {sources.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => handleSourceSwitch(src.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    sourceFilter === src.id
                      ? 'bg-white text-black'
                      : 'bg-[#131318] text-[#9E9EA9] hover:text-white border border-white/[0.07]'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>

            {/* Popular Global Queries */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-[#73737E] flex items-center gap-1 mr-1">
                <Globe className="w-3.5 h-3.5" /> Try:
              </span>
              {quickQueries.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleQuickChip(q)}
                  className="px-3 py-1 rounded-lg bg-[#131318] hover:bg-[#1C1C24] border border-white/[0.07] text-xs text-[#C5C5CE] hover:text-white transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </>
        )}

        {/* MODE 2: MEMORY & FEELING (EXPRESSION SEARCH) */}
        {searchMode === 'memory' && (
          <form
            onSubmit={handleMemorySubmit}
            className="bg-[#121217] border border-white/[0.09] rounded-2xl p-4 sm:p-6 space-y-5"
          >
            <div>
              <label htmlFor="memory-search-input" className="block text-xs font-semibold text-[#D4D4DC] mb-2">
                Describe the feeling, opening sound, or remembered words (Bangla, English, or Banglish)
              </label>
              <textarea
                id="memory-search-input"
                rows={3}
                value={memoryDescription}
                onChange={(e) => setMemoryDescription(e.target.value)}
                placeholder="e.g., গানটা ধীর গিটার দিয়ে শুরু হয়েছিল, আর লাইনটা ছিল 'অনেক বৃষ্টি শেষে...'"
                className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl p-3.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
              />
            </div>

            {/* Quick Expression / Memory Cues */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#9E9EA9]">Add quick memory cues (optional)</div>
              <div className="flex flex-wrap gap-2">
                {MEMORY_SEARCH_CUES.map((cue) => {
                  const active = selectedCues.includes(cue.label);
                  return (
                    <button
                      key={cue.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMemoryCue(cue.label)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FF3358] border-[#FF3358] text-white'
                          : 'bg-[#0A0A0D] border-white/[0.08] text-[#B5B5C0] hover:text-white'
                      }`}
                    >
                      {cue.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[#73737E]">Example prompts:</span>
                {memoryExamples.slice(0, 2).map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleMemoryExample(ex)}
                    className="text-[11px] text-[#C5C5CE] hover:text-white underline underline-offset-2 truncate max-w-[230px] cursor-pointer"
                  >
                    &ldquo;{ex}&rdquo;
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSearchingExpression}
                className="w-full sm:w-auto bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSearchingExpression ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Matching memory...</span>
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    <span>Find Song from Memory</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* RESULTS: TITLE & ARTIST MODE */}
      {searchMode === 'title' && (
        <>
          {searchError && (
            <div className="p-4 rounded-xl bg-[#FF3358]/10 border border-[#FF3358]/30 text-xs text-[#FF6B84]">
              {searchError}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9E9EA9]">
              <span className="font-semibold">
                {isSearchingGlobal
                  ? 'Searching global music catalogs...'
                  : hasSearched || globalSearchResults.length > 0
                  ? `Live internet results (${displayTracks.length})`
                  : `Studio starter catalog (${displayTracks.length})`}
              </span>
              {displayTracks.length > 0 && (
                <span>Click any cover for Full Audio · Click Video to watch</span>
              )}
            </div>

            {isSearchingGlobal ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 bg-[#121217] rounded-2xl border border-white/[0.07]">
                <Loader2 className="w-7 h-7 animate-spin text-[#FF3358]" />
                <p className="text-xs text-[#9E9EA9]">Fetching playable streams from global sources...</p>
              </div>
            ) : displayTracks.length === 0 ? (
              <div className="py-16 text-center bg-[#121217] rounded-2xl border border-white/[0.07] px-4">
                <Music className="w-10 h-10 text-[#5C5C66] mx-auto mb-3" />
                <h3 className="font-display font-bold text-base text-white">No matching tracks found</h3>
                <p className="text-xs text-[#9E9EA9] mt-1">
                  Try a different spelling, or switch to Memory &amp; Feeling if you only remember lines or a vibe.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {displayTracks.map((track, idx) => (
                  <TrackRow key={track.id} track={track} index={idx} queueContext={displayTracks} />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* RESULTS: MEMORY & FEELING MODE */}
      {searchMode === 'memory' && (
        <div className="space-y-4">
          {expressionError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[#FF3358]/10 border border-[#FF3358]/30 text-xs text-[#FF8599]"
            >
              {expressionError}
            </div>
          )}

          {isSearchingExpression ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 bg-[#121217] rounded-2xl border border-white/[0.07]">
              <Loader2 className="w-7 h-7 animate-spin text-[#FF3358]" />
              <p className="text-xs text-[#9E9EA9]">
                Matching your remembered lyrics and emotional cues to playable streams...
              </p>
            </div>
          ) : expressionResults.length > 0 ? (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#9E9EA9]">
                Matched {expressionResults.length} playable songs from your memory
              </div>
              {expressionResults.map((item, idx) => (
                <div
                  key={item.track.id}
                  className="bg-[#121217] border border-white/[0.09] rounded-2xl p-3 sm:p-4 space-y-3"
                >
                  <TrackRow
                    track={item.track}
                    index={idx}
                    queueContext={expressionTracksQueue}
                  />
                  <div className="px-2 sm:px-3 pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-start gap-2 text-[#D4D4DC] min-w-0">
                      <Quote className="w-3.5 h-3.5 text-[#FF3358] shrink-0 mt-0.5" />
                      <span className="italic truncate sm:whitespace-normal">
                        &ldquo;{item.matchedLyric}&rdquo;
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9E9EA9] shrink-0">
                      {item.vibeTag} · {item.matchReason}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : hasSearchedMemory && !expressionError ? (
            <div className="py-14 text-center bg-[#121217] rounded-2xl border border-white/[0.07] px-4">
              <Brain className="w-10 h-10 text-[#5C5C66] mx-auto mb-3" />
              <h3 className="font-display font-bold text-base text-white">No exact memory matches yet</h3>
              <p className="text-xs text-[#9E9EA9] mt-1">
                Try adding a couple more words from the opening line, language, or mood cues above.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
