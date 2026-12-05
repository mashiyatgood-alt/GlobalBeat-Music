import React, { useEffect, useMemo, useState } from 'react';
import { useMusic } from '../context/MusicContext';
import {
  Disc3,
  Mail,
  User as UserIcon,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
  Search,
  Sparkles,
  Headphones,
  HardDrive,
  Loader2,
  X,
} from 'lucide-react';
import { CREATORS_DIRECTORY, MUSIC_CATEGORIES } from '../data/tasteCatalog';
import { CreatorOption } from '../types';
import {
  filterCreatorsDirectory,
  validatePasswordStrength,
  validateSignUpStep1,
} from '../utils/musicLogic';
import { HERO_BANNER_IMAGE } from '../data/mockMusic';
import { CoverArt } from './CoverArt';

export const AuthModal: React.FC = () => {
  const { user, signIn, signUp } = useMusic();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Sign In fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up Step 1 fields
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [usernameEdited, setUsernameEdited] = useState(false);

  // Sign Up Step 2 & 3 taste gathering
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCreators, setSelectedCreators] = useState<string[]>([]);
  const [creatorQuery, setCreatorQuery] = useState('');
  const [liveCreators, setLiveCreators] = useState<CreatorOption[]>([]);
  const [isSearchingCreators, setIsSearchingCreators] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  // Auto-suggest clean @username from displayName until user edits it manually
  useEffect(() => {
    if (usernameEdited) return;
    const suggested = displayName
      .toLowerCase()
      .replace(/[^a-z0-9_.-]+/g, '')
      .slice(0, 20);
    setUsername(suggested);
  }, [displayName, usernameEdited]);

  // Debounced live creator search across global catalogs when user searches in Step 3
  useEffect(() => {
    const clean = creatorQuery.trim();
    if (mode !== 'signup' || step !== 3 || clean.length < 2) {
      setLiveCreators([]);
      setIsSearchingCreators(false);
      return;
    }

    let cancelled = false;
    setIsSearchingCreators(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/music/creators?q=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (!cancelled && res.ok && Array.isArray(data.creators)) {
          setLiveCreators(data.creators);
        }
      } catch {
        if (!cancelled) setLiveCreators([]);
      } finally {
        if (!cancelled) setIsSearchingCreators(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [creatorQuery, mode, step]);

  const combinedCreators = useMemo(() => {
    const base = filterCreatorsDirectory(CREATORS_DIRECTORY, creatorQuery, selectedCategories);
    if (liveCreators.length === 0) return base;
    const seen = new Set(base.map((c) => c.name.toLowerCase()));
    const extra = liveCreators.filter((c) => !seen.has(c.name.toLowerCase()));
    return [...base, ...extra];
  }, [creatorQuery, selectedCategories, liveCreators]);

  if (user) return null;

  const passwordStrength = validatePasswordStrength(password);

  const handleModeSwitch = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setStep(1);
    setFormError(null);
  };

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = signIn(loginEmail, loginPassword);
    if (!res.ok) {
      setFormError(res.error || 'Could not sign in.');
    }
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const handleClean = username.trim().replace(/^@/, '') || displayName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const validation = validateSignUpStep1(displayName, handleClean, email, password);
    if (!validation.valid) {
      setFormError(validation.error || 'Please check your account details.');
      return;
    }
    setUsername(handleClean);
    setStep(2);
  };

  const toggleCategory = (label: string) => {
    setFormError(null);
    setSelectedCategories((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const toggleCreator = (name: string) => {
    setFormError(null);
    setSelectedCreators((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleStep2Next = () => {
    setFormError(null);
    if (selectedCategories.length === 0) {
      setFormError('Select at least 1 music category so we can personalize your stage.');
      return;
    }
    setStep(3);
  };

  const handleCompleteSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (selectedCreators.length === 0) {
      setFormError('Select at least 1 creator or artist you enjoy listening to.');
      return;
    }

    const res = signUp({
      email: email.trim(),
      password,
      username: username.trim().replace(/^@/, ''),
      displayName: displayName.trim(),
      favoriteGenres: selectedCategories,
      favoriteCreators: selectedCreators,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not complete registration.');
    }
  };

  const cleanPreviewHandle = (username || displayName || 'listener')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '') || 'listener';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070709]/96 backdrop-blur-xl overflow-y-auto px-3 py-4 sm:px-6 sm:py-8 flex items-start md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-5xl bg-[#111116] border border-white/[0.1] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-[#F5F4F0] grid grid-cols-1 lg:grid-cols-12 items-stretch my-auto">
        {/* Left Editorial Brand & Taste Calibration Showcase */}
        <div className="lg:col-span-5 relative bg-[#0B0B10] border-b lg:border-b-0 lg:border-r border-white/[0.08] p-4 sm:p-7 lg:p-8 flex flex-col justify-between gap-4 sm:gap-6">
          <div className="relative z-10 space-y-3 sm:space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FF3358] flex items-center justify-center text-white shrink-0">
                <Disc3 className="w-5 h-5" />
              </div>
              <div>
                <h2 id="auth-modal-title" className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
                  GlobalBeat
                </h2>
                <p className="text-[11px] sm:text-xs text-[#9E9EA9]">Full-Length Global Audio &amp; Video</p>
              </div>
            </div>

            {mode === 'signin' ? (
              <div className="space-y-2 sm:space-y-3 pt-1 sm:pt-2">
                <h1 className="font-display text-xl sm:text-3xl font-bold text-white leading-tight">
                  Your private stage, tuned to every note.
                </h1>
                <p className="hidden sm:block text-xs sm:text-sm text-[#A8A8B3] leading-relaxed">
                  Stream full recordings worldwide, switch seamlessly to music video, save tracks offline inside the app, or find forgotten songs by memory.
                </p>
              </div>
            ) : (
              <div className="space-y-2 sm:space-y-3 pt-1 sm:pt-2">
                <div className="text-xs font-semibold text-[#FF3358] tabular-nums">
                  Step {step} of 3 · Taste Calibration
                </div>
                <h1 className="font-display text-xl sm:text-3xl font-bold text-white leading-tight">
                  {step === 1 && 'Claim your listener identity.'}
                  {step === 2 && 'Shape the sound of your Home.'}
                  {step === 3 && 'Pick the creators who inspire you.'}
                </h1>
                <p className="hidden sm:block text-xs sm:text-sm text-[#A8A8B3] leading-relaxed">
                  {step === 1 &&
                    'Create your personal account once—your playlists, likes, offline vault, and taste profile stay synced.'}
                  {step === 2 &&
                    'Every category you pick immediately reshapes your opening recommendations on your Home screen.'}
                  {step === 3 &&
                    'Click creators below or search any artist worldwide. Your first screen will open with songs made for your taste.'}
                </p>
              </div>
            )}

            {/* Dynamic Live Calibration Preview during Sign Up */}
            {mode === 'signup' && (
              <div className="rounded-xl bg-[#15151C] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white truncate">
                    {displayName.trim() || 'Your Profile'}
                  </span>
                  <span className="text-[#9E9EA9] font-mono text-[11px] truncate">
                    @{cleanPreviewHandle}
                  </span>
                </div>
                <div className="space-y-1.5 text-xs text-[#A8A8B3]">
                  <div className="flex items-center justify-between">
                    <span>Selected categories</span>
                    <span className="font-mono tabular-nums text-white font-semibold">
                      {selectedCategories.length}
                    </span>
                  </div>
                  {selectedCategories.length > 0 && (
                    <div className="text-[11px] text-[#C5C5CE] truncate">
                      {selectedCategories.slice(0, 3).join(' · ')}
                      {selectedCategories.length > 3 ? ` +${selectedCategories.length - 3}` : ''}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span>Followed creators</span>
                    <span className="font-mono tabular-nums text-white font-semibold">
                      {selectedCreators.length}
                    </span>
                  </div>
                  {selectedCreators.length > 0 && (
                    <div className="text-[11px] text-[#FF6B84] truncate">
                      {selectedCreators.slice(0, 3).join(' · ')}
                      {selectedCreators.length > 3 ? ` +${selectedCreators.length - 3}` : ''}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Studio Visual Card + Core Feature Pillars (Desktop/Large Showcase) */}
          <div className="hidden lg:block space-y-4 relative z-10">
            <div className="relative h-36 rounded-2xl overflow-hidden border border-white/[0.08]">
              <CoverArt
                src={HERO_BANNER_IMAGE}
                alt="GlobalBeat live studio stage"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B10] via-[#0B0B10]/30 to-transparent" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-[11px] text-[#B5B5C0]">
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 space-y-1">
                <Headphones className="w-3.5 h-3.5 text-[#FF3358]" />
                <div className="font-semibold text-white">Full Tracks</div>
                <div className="text-[10px] text-[#8A8A96]">Audio &amp; Video</div>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 space-y-1">
                <Sparkles className="w-3.5 h-3.5 text-[#FF3358]" />
                <div className="font-semibold text-white">Memory Search</div>
                <div className="text-[10px] text-[#8A8A96]">Find by feeling</div>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5 space-y-1">
                <HardDrive className="w-3.5 h-3.5 text-[#FF3358]" />
                <div className="font-semibold text-white">Offline Vault</div>
                <div className="text-[10px] text-[#8A8A96]">Save in app</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive Auth & Guided Onboarding Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Mode Segmented Toggle: Sign In | Create Account */}
            <div className="flex items-center gap-1 p-1 bg-[#181820] border border-white/[0.08] rounded-xl mb-6">
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white text-black shadow-sm'
                    : 'text-[#9E9EA9] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('signup')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#FF3358] text-white shadow-sm'
                    : 'text-[#9E9EA9] hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Progress Bar for Sign Up Flow */}
            {mode === 'signup' && (
              <div className="mb-6 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { num: 1, title: 'Account' },
                    { num: 2, title: 'Categories' },
                    { num: 3, title: 'Creators' },
                  ].map((s) => {
                    const active = step === s.num;
                    const done = step > s.num;
                    return (
                      <div key={s.num} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            done || active ? 'bg-[#FF3358]' : 'bg-white/[0.08]'
                          }`}
                        />
                        <div
                          className={`text-[11px] font-medium truncate ${
                            active ? 'text-white' : done ? 'text-[#C5C5CE]' : 'text-[#6B6B76]'
                          }`}
                        >
                          {s.num}. {s.title}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mb-5 px-3.5 py-2.5 rounded-xl bg-[#FF3358]/10 border border-[#FF3358]/35 text-[#FF8599] text-xs font-medium"
              >
                {formError}
              </div>
            )}

            {/* SIGN IN FORM */}
            {mode === 'signin' && (
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div>
                  <label htmlFor="signin-email" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
                    <input
                      id="signin-email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signin-password" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
                    <input
                      id="signin-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((s) => !s)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#73737E] hover:text-white cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer mt-2"
                >
                  <span>Sign In &amp; Open My Stage</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs text-[#9E9EA9]">
                  <span>First time here? Build a personalized sound feed in 30 seconds.</span>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('signup')}
                    className="text-[#FF3358] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Create an account →
                  </button>
                </div>
              </form>
            )}

            {/* SIGN UP STEP 1: ACCOUNT CREDENTIALS */}
            {mode === 'signup' && step === 1 && (
              <form onSubmit={handleStep1Next} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="signup-display-name" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                      Your Name
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
                      <input
                        id="signup-display-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Nadia Islam"
                        className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-username" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                      Username
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[#73737E] font-mono">
                        @
                      </span>
                      <input
                        id="signup-username"
                        type="text"
                        required
                        value={username}
                        onChange={(e) => {
                          setUsernameEdited(true);
                          setUsername(e.target.value);
                        }}
                        placeholder="nadia_music"
                        className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-8 pr-4 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-[#C5C5CE] mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="signup-password" className="block text-xs font-medium text-[#C5C5CE]">
                      Password
                    </label>
                    {password && (
                      <span
                        className={`text-[11px] font-medium ${
                          passwordStrength.score === 3
                            ? 'text-[#34D399]'
                            : passwordStrength.score === 2
                            ? 'text-[#FBBF24]'
                            : 'text-[#FF6B84]'
                        }`}
                      >
                        {passwordStrength.label}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-10 pr-11 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#73737E] hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer mt-2"
                >
                  <span>Continue: Pick Music Categories</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* SIGN UP STEP 2: MUSIC CATEGORIES SELECTION */}
            {mode === 'signup' && step === 2 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      Which categories do you enjoy listening to?
                    </h3>
                    <p className="text-xs text-[#9E9EA9]">
                      Pick 1 or more categories — your personalized Home feed starts with these sounds.
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#FF3358] font-semibold">
                    {selectedCategories.length} selected
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {MUSIC_CATEGORIES.map((cat) => {
                    const active = selectedCategories.includes(cat.label);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCategory(cat.label)}
                        className={`text-left p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                          active
                            ? 'bg-[#FF3358]/14 border-[#FF3358] text-white'
                            : 'bg-[#0A0A0D] hover:bg-[#171720] border-white/[0.08] text-[#D4D4DC]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold truncate">{cat.label}</div>
                          <div className="text-[11px] text-[#8E8E9B] mt-0.5 line-clamp-1">{cat.subtitle}</div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                            active
                              ? 'bg-[#FF3358] border-[#FF3358] text-white'
                              : 'border-white/[0.18] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setStep(1);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-[#C5C5CE] flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2Next}
                    className="flex-1 sm:flex-initial bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-6 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Next: Choose Creators</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* SIGN UP STEP 3: CREATORS & ARTISTS PICKER WITH LIVE SEARCH */}
            {mode === 'signup' && step === 3 && (
              <form onSubmit={handleCompleteSignUp} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      Choose your favorite creators &amp; artists
                    </h3>
                    <p className="text-xs text-[#9E9EA9]">
                      Search any artist worldwide or tap below to shape your First-Look recommendations.
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#FF3358] font-semibold">
                    {selectedCreators.length} selected
                  </span>
                </div>

                {/* Live Creator Search Bar */}
                <div className="relative">
                  <label htmlFor="creator-directory-search" className="sr-only">
                    Search music creators and artists
                  </label>
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#73737E]" />
                  <input
                    id="creator-directory-search"
                    type="search"
                    value={creatorQuery}
                    onChange={(e) => setCreatorQuery(e.target.value)}
                    placeholder="Search any creator (e.g. Artcell, Arijit Singh, Coldplay, Shunno)..."
                    className="w-full bg-[#0A0A0D] border border-white/[0.1] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-[#5C5C66] focus:outline-none focus:border-[#FF3358]"
                  />
                  {isSearchingCreators && (
                    <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[#FF3358]" />
                  )}
                </div>

                {/* Selected Creators Strip */}
                {selectedCreators.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedCreators.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => toggleCreator(name)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF3358] text-white text-xs font-medium hover:bg-[#E6294B] cursor-pointer"
                      >
                        <span>{name}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Creators Directory Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[240px] overflow-y-auto pr-1">
                  {combinedCreators.length === 0 ? (
                    <div className="col-span-full py-8 text-center text-xs text-[#8E8E9B]">
                      {isSearchingCreators
                        ? 'Searching global artists...'
                        : 'No creators matched. Try another artist name.'}
                    </div>
                  ) : (
                    combinedCreators.map((cr) => {
                      const active = selectedCreators.includes(cr.name);
                      return (
                        <button
                          key={cr.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleCreator(cr.name)}
                          className={`text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                            active
                              ? 'bg-[#FF3358]/14 border-[#FF3358] text-white'
                              : 'bg-[#0A0A0D] hover:bg-[#171720] border-white/[0.08] text-[#D4D4DC]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {cr.avatarUrl ? (
                              <CoverArt
                                src={cr.avatarUrl}
                                alt={cr.name}
                                className="w-9 h-9 rounded-lg object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-[#1C1C26] border border-white/[0.08] flex items-center justify-center font-display font-bold text-xs text-[#FF6B84] shrink-0">
                                {cr.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold truncate">{cr.name}</div>
                              <div className="text-[11px] text-[#8E8E9B] truncate">
                                {cr.genre} · {cr.region}
                              </div>
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                              active
                                ? 'bg-[#FF3358] border-[#FF3358] text-white'
                                : 'border-white/[0.18] text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setStep(2);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-[#C5C5CE] flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    className="flex-1 sm:flex-initial bg-[#FF3358] hover:bg-[#E6294B] text-white font-semibold px-6 py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Build My Personalized Home</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
