import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  className?: string;
}

export const CoverArt: React.FC<CoverArtProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const initial = alt.trim().charAt(0).toUpperCase() || 'G';
    return (
      <div
        className={`bg-gradient-to-br from-[#1C1C24] via-[#131318] to-[#0A0A0D] flex flex-col items-center justify-center border border-white/[0.08] text-[#F5F4F0] select-none ${className}`}
        aria-label={alt}
      >
        <Disc3 className="w-1/3 h-1/3 text-[#FF3358]/80 mb-1" />
        <span className="font-display font-bold text-xs tracking-wider text-white/60">{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
