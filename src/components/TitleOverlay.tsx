import { Grid3X3, HelpCircle, Music, Play, VolumeX } from 'lucide-react';
import { TitleLockup } from './GameIcons';
import { BrandBadge } from './BrandLogo';

interface TitleOverlayProps {
  currentLevel: number;
  highestUnlocked: number;
  bestScore: number;
  bgmMuted: boolean;
  onStart: () => void;
  onOpenLevels: () => void;
  onOpenGuide: () => void;
  onToggleBgm: () => void;
}

export function TitleOverlay({
  currentLevel,
  highestUnlocked,
  bestScore,
  bgmMuted,
  onStart,
  onOpenLevels,
  onOpenGuide,
  onToggleBgm,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-10 pointer-events-none">
      {/* Top-left How To Play / Petunjuk button */}
      <button
        type="button"
        onClick={onOpenGuide}
        aria-label="Petunjuk Bermain"
        title="Petunjuk Bermain"
        className="fixed top-4 left-4 z-30 flex items-center justify-center w-11 h-11 rounded-xl bg-[#f9d835] hover:bg-[#ffe14d] active:translate-y-0.5 text-[#5c2a0a] border-2 border-b-4 border-[#8c4718] shadow-md transition-transform pointer-events-auto cursor-pointer"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {/* Subtle top-right music toggle */}
      <button
        type="button"
        onClick={onToggleBgm}
        aria-label={bgmMuted ? 'Nyalakan Musik' : 'Matikan Musik'}
        title={bgmMuted ? 'Nyalakan Musik' : 'Matikan Musik'}
        className={`fixed top-4 right-4 z-30 flex items-center justify-center w-11 h-11 rounded-xl border-b-4 shadow-md transition-transform pointer-events-auto cursor-pointer ${
          bgmMuted
            ? 'bg-slate-600 hover:bg-slate-500 text-slate-200 border-slate-800'
            : 'bg-[#26a9e0] hover:bg-[#3cb9ef] text-white border-[#156594]'
        }`}
      >
        {bgmMuted ? <VolumeX className="w-5 h-5" /> : <Music className="w-5 h-5" />}
      </button>

      {/* Upper calm area with bespoke title lockup */}
      <div className="flex flex-col items-center mt-2 sm:mt-4">
        <TitleLockup />
        {bestScore > 0 && (
          <p className="mt-1 px-4 py-1 rounded-full bg-[#fdf4d7]/95 border-2 border-[#8c4718] text-sm font-bold text-[#6b310b] shadow-sm tabular-nums">
            Skor Terbaik {bestScore.toLocaleString('id-ID')} · Level Terbuka {highestUnlocked}
          </p>
        )}
      </div>

      {/* Lower primary CTA over live breathing 3D shelves */}
      <div className="flex flex-col items-center gap-3.5 mb-2 pointer-events-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-[#f9d835] hover:bg-[#ffe14d] active:translate-y-0.5 text-[#5c2a0a] font-display font-bold text-2xl border-2 border-[#8c4718] border-b-[6px] shadow-[0_8px_18px_rgba(62,28,6,0.3)] transition-transform cursor-pointer whitespace-nowrap"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>{currentLevel > 1 ? `Lanjut Level ${currentLevel}` : 'Mulai Main'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            aria-label="Pilih Level"
            className="flex items-center justify-center w-14 h-14 rounded-2xl bg-[#f39224] hover:bg-[#ffa238] active:translate-y-0.5 text-white border-2 border-[#8c4718] border-b-[6px] shadow-[0_8px_18px_rgba(62,28,6,0.3)] transition-transform cursor-pointer"
          >
            <Grid3X3 className="w-6 h-6" />
          </button>
        </div>

        <p className="px-4 py-1 rounded-full bg-[#fdf4d7]/92 border-2 border-[#9b511e] text-xs sm:text-sm font-bold text-[#5c2a0a] text-center shadow-sm">
          Seret atau ketuk barang dapur · 3 sejenis langsung pecah · U Urungkan · H Petunjuk
        </p>

        <div className="px-3.5 py-1 rounded-2xl bg-[#fdf4d7]/92 border-2 border-[#8c4718]/75 shadow-sm">
          <BrandBadge label="oleh" logoClassName="w-20 sm:w-22" />
        </div>
      </div>
    </div>
  );
}
