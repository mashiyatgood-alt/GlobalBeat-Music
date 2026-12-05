import React, { useState } from 'react';
import { Track } from '../types';
import { useMusic } from '../context/MusicContext';
import { X, Share2, Copy, Check, Download, MessageCircle, Send, Globe, Sparkles } from 'lucide-react';
import { CoverArt } from './CoverArt';

interface ShareModalProps {
  track: Track | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ track, isOpen, onClose }) => {
  const { downloadTrackToDevice } = useMusic();
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  if (!isOpen || !track) return null;

  const shareUrl = `${window.location.origin}/?track=${track.id}`;
  const shareText = `🎵 Listen to "${track.title}" by ${track.artist} on GlobalBeat! Experience immersive high-definition sound.`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleNativeShare = async () => {
    setIsSharing(true);
    setShareError(null);
    try {
      let imageFile: File | undefined;
      if (track.coverUrl) {
        try {
          const res = await fetch(track.coverUrl);
          const blob = await res.blob();
          imageFile = new File([blob], `${track.title.replace(/[^a-zA-Z0-9]/g, '_')}_poster.jpg`, { type: blob.type || 'image/jpeg' });
        } catch {
          // ignore image fetch error if offline or cors
        }
      }

      if (navigator.canShare && navigator.canShare({ files: imageFile ? [imageFile] : undefined })) {
        await navigator.share({
          title: track.title,
          text: shareText,
          url: shareUrl,
          files: imageFile ? [imageFile] : undefined,
        });
      } else if (navigator.share) {
        await navigator.share({
          title: track.title,
          text: shareText,
          url: shareUrl,
        });
      } else {
        handleCopyLink();
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setShareError('Native share unavailable. Use quick buttons below.');
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleWhatsAppShare = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`;
    window.open(url, '_blank');
  };

  const handleTwitterShare = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, '_blank');
  };

  const handleDownloadPoster = async () => {
    try {
      const res = await fetch(track.coverUrl);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${track.artist} - ${track.title} Poster.jpg`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      window.open(track.coverUrl, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-[#121217] border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 text-white space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-[#FF3358]" />
            <h2 className="text-lg font-bold">Share Track & Poster</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Poster Card Preview */}
        <div className="relative rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 p-4 flex items-center gap-4 shadow-xl">
          <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 shadow-lg">
            <CoverArt src={track.coverUrl} alt={track.title} className="w-full h-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FF3358] uppercase tracking-wider mb-1">
              <Sparkles className="w-3 h-3" /> GlobalBeat Original
            </div>
            <h3 className="font-bold text-base truncate text-white">{track.title}</h3>
            <p className="text-xs text-zinc-400 truncate">{track.artist}</p>
            <span className="text-[10px] text-zinc-500 mt-1 block font-mono">globalbeat.app</span>
          </div>
        </div>

        {shareError && (
          <div className="p-3 rounded-xl bg-[#FF3358]/10 border border-[#FF3358]/30 text-xs text-[#FF3358]">
            {shareError}
          </div>
        )}

        {/* Primary Native Share Button (includes poster image) */}
        <button
          type="button"
          onClick={handleNativeShare}
          disabled={isSharing}
          className="w-full py-3.5 px-4 bg-[#FF3358] hover:bg-[#e0284c] text-white font-bold rounded-2xl transition-all shadow-lg shadow-[#FF3358]/30 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-5 h-5" />
          <span>{isSharing ? 'Preparing Poster & Link...' : 'Share Song & Poster Image'}</span>
        </button>

        {/* Quick Share Apps */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-[#25D366] font-semibold rounded-xl text-xs transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleTwitterShare}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#FF3358]" />
            <span>Twitter / X</span>
          </button>
        </div>

        {/* Link Copy & Poster Download */}
        <div className="space-y-3 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-300 font-mono truncate"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownloadPoster}
              className="flex-1 py-2.5 px-3 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer border border-white/5"
            >
              <Download className="w-4 h-4 text-[#FF3358]" />
              <span>Download Poster Image</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
