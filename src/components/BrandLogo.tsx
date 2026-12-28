import { useEffect, useState } from 'react';

export const BRAND_LOGO_URL = '/assets/aistudio/1798442280631_317b8e9d.png';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

/**
 * Tightly crops the transparent padding around the 1024x1024 GECCKO GAME logo
 * so it sits centered and crisp at any size with zero white box or wasted space.
 */
export function BrandLogo({ className = 'w-24', alt = 'GECCKO GAME' }: BrandLogoProps) {
  return (
    <span
      className={`relative block overflow-hidden aspect-[890/651] shrink-0 pointer-events-none select-none ${className}`}
    >
      <img
        src={BRAND_LOGO_URL}
        alt={alt}
        draggable={false}
        className="absolute left-1/2 top-1/2 max-w-none w-[115.06%] h-auto -translate-x-1/2 -translate-y-[51.1%] drop-shadow-[0_2px_4px_rgba(48,22,4,0.2)]"
      />
    </span>
  );
}

interface BrandBadgeProps {
  label?: string;
  logoClassName?: string;
  className?: string;
}

export function BrandBadge({
  label = 'oleh',
  logoClassName = 'w-16',
  className = '',
}: BrandBadgeProps) {
  return (
    <div className={`inline-flex items-center justify-center gap-1.5 ${className}`}>
      {label && (
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c4718]">
          {label}
        </span>
      )}
      <BrandLogo className={logoClassName} />
    </div>
  );
}

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1500);
    const doneTimer = window.setTimeout(() => onDone(), 1920);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  const handleSkip = () => {
    if (fading) return;
    setFading(true);
    window.setTimeout(() => onDone(), 240);
  };

  return (
    <div
      onClick={handleSkip}
      role="presentation"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#49b8f0] via-[#83d8fa] to-[#65bc3c] cursor-pointer select-none transition-opacity duration-[380ms] ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle sunny halo behind the brand logo */}
      <div
        className="absolute w-[min(92vw,520px)] aspect-square rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(255,253,230,0.82) 0%, rgba(255,250,210,0.34) 48%, rgba(255,250,210,0) 74%)',
        }}
      />

      <div className="relative flex flex-col items-center px-6 animate-splash-pop">
        <BrandLogo className="w-[min(78vw,340px)] drop-shadow-[0_12px_24px_rgba(32,16,6,0.28)]" />
        <p className="mt-3 px-4 py-1 rounded-full bg-[#fdf4d7]/95 border-2 border-[#8c4718] font-display font-bold text-sm sm:text-base text-[#6b310b] tracking-wide shadow-md">
          Mempersembahkan · Dapur Rapi 3D
        </p>

        {/* Simple sunlit progress bar */}
        <div className="mt-5 w-44 h-2.5 rounded-full bg-[#fdf4d7]/65 border-2 border-[#8c4718] overflow-hidden shadow-inner">
          <div className="h-full rounded-full bg-gradient-to-r from-[#f9d835] via-[#f39224] to-[#d9388c] animate-splash-bar" />
        </div>
      </div>
    </div>
  );
}
