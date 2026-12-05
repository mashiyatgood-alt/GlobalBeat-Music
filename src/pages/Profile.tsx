import React, { useState, useRef } from 'react';
import { useMusic } from '../context/MusicContext';
import { Check, Upload, ShieldCheck, Sliders } from 'lucide-react';
import { PRESET_AVATARS } from '../data/mockMusic';
import { CoverArt } from '../components/CoverArt';
import { TasteEditorModal } from '../components/TasteEditorModal';
import { validateProfileUpdate } from '../utils/musicLogic';

export const Profile: React.FC = () => {
  const { user, updateProfile, tracks, playlists } = useMusic();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isTasteModalOpen, setIsTasteModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!user) return null;

  const likedCount = tracks.filter((t) => t.isLiked).length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const check = validateProfileUpdate(displayName, username);
    if (!check.valid) {
      setErrorMsg(check.error || 'Invalid profile fields.');
      return;
    }
    updateProfile({
      displayName: displayName.trim(),
      username: username.trim().replace(/^@/, ''),
      bio: bio.trim(),
      avatarUrl: avatarUrl.trim() || user.avatarUrl,
    });
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-36">
      <TasteEditorModal isOpen={isTasteModalOpen} onClose={() => setIsTasteModalOpen(false)} />

      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#F5F4F0]">Profile Settings</h1>
        <p className="text-xs md:text-sm text-[#9E9EA9] mt-1">
          Update your display name, username, avatar photo, bio, and music preferences
        </p>
      </div>

      {/* Music Taste Summary Card */}
      <section className="bg-[#121217] border border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <h2 className="font-display text-base font-bold text-white">Your Personalized Taste</h2>
          <p className="text-xs text-[#A8A8B3]">
            Categories: {(user.favoriteGenres || []).join(' · ') || 'None selected'}
          </p>
          <p className="text-xs text-[#9E9EA9]">
            Creators: {(user.favoriteCreators || []).join(' · ') || 'None selected'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsTasteModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-[#FF3358]" />
          <span>Edit Categories &amp; Creators</span>
        </button>
      </section>

      {successMsg && (
        <div className="bg-[#10B981]/10 border border-[#10B981]/30 text-[#34D399] p-3.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
          <Check className="w-4 h-4 shrink-0" />
          <span>Profile updated successfully.</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-[#FF3358]/10 border border-[#FF3358]/30 text-[#FF6B84] p-3.5 rounded-xl text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#121217] border border-white/[0.08] rounded-2xl p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-white/[0.08]">
          <div className="relative shrink-0">
            <CoverArt
              src={avatarUrl || user.avatarUrl}
              alt={displayName || user.displayName}
              className="w-24 h-24 rounded-2xl object-cover border border-white/[0.12]"
            />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h2 className="font-display text-xl font-bold text-white truncate">{user.displayName}</h2>
              {user.isVerified && <ShieldCheck className="w-4 h-4 text-[#FF3358] shrink-0" />}
            </div>
            <p className="text-xs text-[#9E9EA9]">
              @{user.username} · {user.email}
            </p>
            <p className="text-xs text-[#73737E] tabular-nums">
              {likedCount} liked songs · {playlists.length} playlists
            </p>
            <div className="pt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Upload profile picture file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium text-[#F5F4F0] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#FF3358]" />
                <span>Upload Photo</span>
              </button>
            </div>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[#C5C5CE] mb-2">Studio avatars</span>
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {PRESET_AVATARS.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setAvatarUrl(url)}
                aria-label={`Select studio avatar ${i + 1}`}
                className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-transform shrink-0 cursor-pointer ${
                  avatarUrl === url ? 'border-[#FF3358] scale-105' : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <CoverArt src={url} alt={`Studio avatar ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="profile-display-name" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
              Display name
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF3358]"
            />
          </div>

          <div>
            <label htmlFor="profile-username" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
              Username
            </label>
            <input
              id="profile-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF3358]"
            />
          </div>

          <div>
            <label htmlFor="profile-avatar-url" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
              Profile picture URL
            </label>
            <input
              id="profile-avatar-url"
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="/src/assets/images/..."
              className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF3358]"
            />
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl p-3.5 text-sm text-white focus:outline-none focus:border-[#FF3358]"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold py-3 rounded-xl transition-colors text-sm cursor-pointer"
        >
          Save Profile
        </button>
      </form>
    </div>
  );
};

