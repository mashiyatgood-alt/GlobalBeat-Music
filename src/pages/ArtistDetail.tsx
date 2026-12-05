import React from 'react';
import { useMusic } from '../context/MusicContext';
import { TrackRow } from '../components/TrackRow';
import { UserCheck, UserPlus, ShieldCheck, Disc3, Music2, ArrowLeft, Sparkles } from 'lucide-react';

export const ArtistDetail: React.FC = () => {
  const {
    artistProfiles,
    followedArtistIds,
    toggleFollowArtist,
    selectedArtistId,
    tracks,
    playlists,
    setActiveTab,
    playTrack,
  } = useMusic();

  const artist = artistProfiles[selectedArtistId || ''] || {
    id: selectedArtistId || 'unknown',
    name: selectedArtistId || 'Unknown Artist',
    genre: 'Independent Creator',
    avatarUrl: '/src/assets/images/avatar_studio_portrait_1796479489150.jpg',
    bannerUrl: '/src/assets/images/hero_concert_stage_1796479486847.jpg',
    bio: 'Dedicated independent creator crafting rich immersive soundscapes, live studio sessions, and deep electronic grooves.',
    followersCount: 1420,
    monthlyListeners: 8900,
    isVerified: true,
    topSongIds: [],
  };

  const isFollowing = followedArtistIds.includes(artist.id);

  const artistTracks = tracks.filter(
    (t) => t.artist.toLowerCase() === artist.name.toLowerCase()
  );
  const displayTracks = artistTracks.length > 0 ? artistTracks : tracks.slice(0, 4);

  const artistPlaylists = playlists.filter(
    (p) =>
      p.creatorName.toLowerCase() === artist.name.toLowerCase() ||
      p.trackIds.some((id) => artistTracks.some((t) => t.id === id))
  );

  const handlePlayAll = () => {
    if (displayTracks.length > 0) {
      playTrack(displayTracks[0], displayTracks);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0D] text-white pb-32">
      <div className="relative h-72 md:h-96 w-full overflow-hidden">
        <img
          src={artist.bannerUrl}
          alt={artist.name}
          className="w-full h-full object-cover filter brightness-75 transform hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0D] via-[#0A0A0D]/60 to-transparent" />
        
        <button
          onClick={() => setActiveTab('home')}
          className="absolute top-6 left-6 z-10 flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur-md rounded-full text-zinc-300 hover:text-white hover:bg-black/80 transition-all border border-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back</span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-6 -mt-24 relative z-10">
        <div className="flex flex-col md:flex-row items-start md:items-end gap-6 pb-8 border-b border-white/10">
          <img
            src={artist.avatarUrl}
            alt={artist.name}
            className="w-36 h-36 md:w-44 md:h-44 rounded-2xl object-cover ring-4 ring-[#0A0A0D] shadow-2xl bg-zinc-800"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-[#FF3358]/20 text-[#FF3358] border border-[#FF3358]/30 rounded-full text-xs font-semibold tracking-wide uppercase">
                {artist.genre}
              </span>
              {artist.isVerified && (
                <div className="flex items-center gap-1 text-[#FF3358] bg-[#FF3358]/10 px-2.5 py-1 rounded-full text-xs font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Creator</span>
                </div>
              )}
            </div>

            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-2">
              {artist.name}
            </h1>
            
            <div className="flex flex-wrap items-center gap-6 text-sm text-zinc-400">
              <div>
                <span className="text-white font-bold">{artist.followersCount.toLocaleString()}</span> Followers
              </div>
              <div>
                <span className="text-white font-bold">{artist.monthlyListeners.toLocaleString()}</span> Monthly Listeners
              </div>
              <div>
                <span className="text-white font-bold">{displayTracks.length}</span> Studio Tracks
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <button
              onClick={() => toggleFollowArtist(artist.id)}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-lg ${
                isFollowing
                  ? 'bg-zinc-800 text-white hover:bg-zinc-700 border border-white/10'
                  : 'bg-[#FF3358] text-white hover:bg-[#e0284c] shadow-[#FF3358]/30 hover:scale-105'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-5 h-5 text-emerald-400" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  <span>Follow Artist</span>
                </>
              )}
            </button>

            <button
              onClick={handlePlayAll}
              className="px-6 py-3 bg-white text-black hover:bg-zinc-200 font-bold rounded-xl transition-all shadow-xl hover:scale-105 flex items-center gap-2"
            >
              <Disc3 className="w-5 h-5 animate-spin-slow" />
              <span>Play All</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-8">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Music2 className="w-5 h-5 text-[#FF3358]" />
                <span>Discography & Studio Releases</span>
              </h2>
              {displayTracks.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-900/50 border border-white/5 text-center text-zinc-400">
                  No tracks available yet for this creator.
                </div>
              ) : (
                <div className="space-y-2">
                  {displayTracks.map((track, idx) => (
                    <TrackRow key={track.id} track={track} index={idx} queueContext={displayTracks} />
                  ))}
                </div>
              )}
            </div>

            {artistPlaylists.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-white mb-4">Featured Playlists</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {artistPlaylists.map((pl) => (
                    <div
                      key={pl.id}
                      className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 hover:border-[#FF3358]/50 transition-all cursor-pointer group flex items-center gap-4"
                    >
                      <img src={pl.coverUrl} alt={pl.title} className="w-16 h-16 rounded-xl object-cover" />
                      <div>
                        <h3 className="font-bold text-white group-hover:text-[#FF3358] transition-colors">
                          {pl.title}
                        </h3>
                        <p className="text-xs text-zinc-400 line-clamp-1">{pl.description}</p>
                        <span className="text-xs text-zinc-500 mt-1 block">{pl.trackIds.length} tracks</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-[#121217] border border-white/10 shadow-xl space-y-4">
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FF3358]" />
                <span>About Creator</span>
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">{artist.bio}</p>
              
              <div className="pt-4 border-t border-white/10 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Primary Genre</span>
                  <span className="text-white font-medium">{artist.genre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Global Ranking</span>
                  <span className="text-white font-medium">Top 50 Creator</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Audio Fidelity</span>
                  <span className="text-[#FF3358] font-bold">Lossless 24-Bit / 96kHz</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
