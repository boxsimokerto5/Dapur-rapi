import {
  ArrowRight,
  Grid3X3,
  HelpCircle,
  Layers,
  Lock,
  MoveHorizontal,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { HudSnapshot, SavedProgress } from '../game/types';
import { HammerIcon, MagicWandIcon, PinwheelIcon, StarIcon } from './GameIcons';
import { BrandBadge } from './BrandLogo';

const LEVEL_COLORS = [
  'bg-[#26a9e0] border-[#156594] text-white',
  'bg-[#f9d835] border-[#8c4718] text-[#5c2a0a]',
  'bg-[#43b047] border-[#226624] text-white',
  'bg-[#f39224] border-[#8c4718] text-white',
  'bg-[#d9388c] border-[#7a174a] text-white',
  'bg-[#7c45a8] border-[#431c61] text-white',
  'bg-[#e03535] border-[#7f1616] text-white',
];

interface VictoryModalProps {
  hud: HudSnapshot;
  onNext: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
}

export function VictoryModal({ hud, onNext, onReplay, onOpenLevels }: VictoryModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1c3d15]/50 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#fdf4d7] border-4 border-[#8c4718] p-6 text-center shadow-2xl">
        <div className="flex items-center justify-center gap-2 mb-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className={idx === 2 ? '-mt-3 scale-115' : ''}>
              <StarIcon filled={hud.earnedStars >= idx} className="w-11 h-11" />
            </div>
          ))}
        </div>

        <h2 className="font-display font-bold text-3xl text-[#d9388c]">
          Level {hud.level} Selesai!
        </h2>
        <p className="mt-1.5 text-sm font-bold text-[#6b310b] tabular-nums">
          Skor {hud.score.toLocaleString('id-ID')} · Sisa {hud.movesLeft} langkah
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onNext}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-[#43b047] hover:bg-[#53c458] text-white font-display font-bold text-xl border-2 border-b-[5px] border-[#226624] cursor-pointer"
          >
            <span>Level Berikutnya</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#f39224] hover:bg-[#ffa238] text-white font-bold text-sm border-2 border-b-4 border-[#8c4718] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi</span>
            </button>
            <button
              type="button"
              onClick={onOpenLevels}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#26a9e0] hover:bg-[#3cb9ef] text-white font-bold text-sm border-2 border-b-4 border-[#156594] cursor-pointer"
            >
              <Grid3X3 className="w-4 h-4" />
              <span>Pilih Level</span>
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#8c4718]/20 flex justify-center">
          <BrandBadge label="oleh" logoClassName="w-16" className="opacity-95" />
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  onReplay: () => void;
  onOpenLevels: () => void;
}

export function GameOverModal({ hud, onReplay, onOpenLevels }: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#3a120a]/55 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#fdf4d7] border-4 border-[#e03535] p-6 text-center shadow-2xl">
        <h2 className="font-display font-bold text-3xl text-[#e03535]">
          Langkah Habis
        </h2>
        <p className="mt-2 text-sm font-bold text-[#6b310b] tabular-nums">
          Sisa {hud.remainingItems} barang di rak · Skor {hud.score.toLocaleString('id-ID')}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-[#f9d835] hover:bg-[#ffe14d] text-[#5c2a0a] font-display font-bold text-xl border-2 border-b-[5px] border-[#8c4718] cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Ulangi Level {hud.level}</span>
          </button>
          <button
            type="button"
            onClick={onOpenLevels}
            className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-[#26a9e0] hover:bg-[#3cb9ef] text-white font-bold text-sm border-2 border-b-4 border-[#156594] cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4" />
            <span>Pilih Level</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  level: number;
  onResume: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
  onOpenGuide: () => void;
  onTitle: () => void;
}

export function PauseModal({
  level,
  onResume,
  onReplay,
  onOpenLevels,
  onOpenGuide,
  onTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#233f1b]/50 p-4">
      <div className="w-full max-w-xs rounded-3xl bg-[#fdf4d7] border-4 border-[#8c4718] p-6 text-center shadow-2xl">
        <h2 className="font-display font-bold text-3xl text-[#5c2a0a]">
          Jeda
        </h2>
        <p className="mt-1 text-sm font-bold text-[#8c4718] tabular-nums">
          Level {level}
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-[#43b047] hover:bg-[#53c458] text-white font-display font-bold text-xl border-2 border-b-[5px] border-[#226624] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Lanjut</span>
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#f39224] hover:bg-[#ffa238] text-white font-bold text-sm border-2 border-b-4 border-[#8c4718] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ulangi Level</span>
          </button>
          <button
            type="button"
            onClick={onOpenLevels}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#26a9e0] hover:bg-[#3cb9ef] text-white font-bold text-sm border-2 border-b-4 border-[#156594] cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4" />
            <span>Pilih Level</span>
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#f9d835] hover:bg-[#ffe14d] text-[#5c2a0a] font-bold text-sm border-2 border-b-4 border-[#8c4718] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Cara Bermain</span>
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 text-xs font-bold text-[#8c4718] hover:text-[#5c2a0a] cursor-pointer"
          >
            Kembali ke Judul
          </button>
        </div>

        <div className="mt-2 pt-2.5 border-t border-[#8c4718]/20 flex justify-center">
          <BrandBadge label="" logoClassName="w-16" className="opacity-90" />
        </div>
      </div>
    </div>
  );
}

interface HowToPlayModalProps {
  currentLevel: number;
  isOnTitle: boolean;
  hideGuideOnLaunch: boolean;
  onToggleHideOnLaunch: (hide: boolean) => void;
  onPlay: () => void;
  onClose: () => void;
}

export function HowToPlayModal({
  currentLevel,
  isOnTitle,
  hideGuideOnLaunch,
  onToggleHideOnLaunch,
  onPlay,
  onClose,
}: HowToPlayModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b3a17]/60 p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#fdf4d7] border-4 border-[#8c4718] p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#f9d835] border-2 border-b-4 border-[#8c4718] text-[#5c2a0a] shadow-sm">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-2xl leading-none text-[#5c2a0a]">
                Petunjuk Bermain
              </h2>
              <p className="text-xs font-bold text-[#8c4718] mt-0.5">
                Dapur Rapi 3D
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Petunjuk"
            className="w-9 h-9 rounded-xl bg-[#e03535] hover:bg-[#f04747] text-white flex items-center justify-center border-2 border-b-4 border-[#7f1616] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Vivid Color-Coded Steps */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 rounded-2xl bg-white/85 border-2 border-[#26a9e0] p-3 shadow-sm">
            <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#26a9e0] border-2 border-b-4 border-[#156594] text-white shrink-0">
              <MoveHorizontal className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-[#156594] leading-tight">
                1. Geser atau Ketuk Barang
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#5c2a0a] leading-snug mt-0.5">
                Seret botol atau barang dapur ke slot kosong, atau ketuk barang lalu ketuk slot tujuan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/85 border-2 border-[#43b047] p-3 shadow-sm">
            <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#43b047] border-2 border-b-4 border-[#226624] text-white shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-[#226624] leading-tight">
                2. Kumpulkan 3 Sejenis
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#5c2a0a] leading-snug mt-0.5">
                Saat 3 barang yang sama berada dalam 1 kotak rak, ketiganya langsung pecah dan hilang!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/85 border-2 border-[#f39224] p-3 shadow-sm">
            <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#f39224] border-2 border-b-4 border-[#8c4718] text-white shrink-0">
              <Layers className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-[#8c4718] leading-tight">
                3. Buka Baris Belakang
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#5c2a0a] leading-snug mt-0.5">
                Kosongkan semua slot depan di sebuah rak agar stok botol di belakang otomatis maju.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/85 border-2 border-[#d9388c] p-3 shadow-sm">
            <div className="flex items-center justify-center gap-0.5 w-11 h-11 rounded-xl bg-[#d9388c] border-2 border-b-4 border-[#7a174a] shrink-0 px-0.5">
              <HammerIcon className="w-5 h-5" />
              <PinwheelIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-[#7a174a] leading-tight flex items-center gap-1.5">
                <span>4. Gunakan Bantuan</span>
                <MagicWandIcon className="w-4 h-4 inline shrink-0" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#5c2a0a] leading-snug mt-0.5">
                Pakai Palu (pecah 3), Kincir Acak, atau Sapu Ajaib (Level 5+) jika rak mulai penuh.
              </p>
            </div>
          </div>
        </div>

        {/* Star Tip */}
        <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#f9d835]/35 border border-[#8c4718]/40 px-3 py-2 text-center">
          <StarIcon filled className="w-4 h-4 shrink-0" />
          <span className="text-xs font-bold text-[#5c2a0a]">
            Habiskan semua barang sebelum langkah habis untuk raih 3 bintang!
          </span>
        </div>

        {/* Don't show again checkbox */}
        <label className="mt-3 flex items-center justify-center gap-2 text-xs font-bold text-[#6b310b] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hideGuideOnLaunch}
            onChange={(e) => onToggleHideOnLaunch(e.target.checked)}
            className="w-4 h-4 accent-[#43b047] rounded cursor-pointer"
          />
          <span>Jangan tampilkan otomatis saat dibuka</span>
        </label>

        {/* Actions */}
        <div className="mt-3.5 flex gap-2.5">
          {isOnTitle ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-2xl bg-[#26a9e0] hover:bg-[#3cb9ef] active:translate-y-0.5 text-white font-display font-bold text-base border-2 border-b-4 border-[#156594] cursor-pointer"
              >
                Lihat Menu
              </button>
              <button
                type="button"
                onClick={onPlay}
                className="flex-[1.5] flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#43b047] hover:bg-[#53c458] active:translate-y-0.5 text-white font-display font-bold text-lg border-2 border-b-4 border-[#226624] cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{currentLevel > 1 ? `Lanjut Lvl ${currentLevel}` : 'Ayo Main!'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-[#43b047] hover:bg-[#53c458] active:translate-y-0.5 text-white font-display font-bold text-lg border-2 border-b-[5px] border-[#226624] cursor-pointer"
            >
              Mengerti, Lanjut Main!
            </button>
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#8c4718]/20 flex justify-center">
          <BrandBadge label="dikembangkan oleh" logoClassName="w-16" />
        </div>
      </div>
    </div>
  );
}

interface LevelSelectModalProps {
  progress: SavedProgress;
  onSelect: (level: number) => void;
  onClose: () => void;
}

export function LevelSelectModal({ progress, onSelect, onClose }: LevelSelectModalProps) {
  const count = Math.max(12, Math.ceil((progress.highestUnlocked + 3) / 4) * 4);
  const levels = Array.from({ length: count }, (_, i) => i + 1);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#233f1b]/52 p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#fdf4d7] border-4 border-[#8c4718] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-2xl text-[#5c2a0a]">
            Pilih Level
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-xl bg-[#e03535] hover:bg-[#f04747] text-white flex items-center justify-center border-2 border-b-4 border-[#7f1616] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3 max-h-[60vh] overflow-y-auto pr-1">
          {levels.map((lvl) => {
            const unlocked = lvl <= progress.highestUnlocked;
            const stars = progress.stars[lvl] || 0;
            const colorClass = LEVEL_COLORS[(lvl - 1) % LEVEL_COLORS.length];
            return (
              <button
                key={lvl}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelect(lvl)}
                className={`flex flex-col items-center justify-center py-2.5 rounded-2xl border-2 border-b-4 transition-transform tabular-nums ${
                  unlocked
                    ? `${colorClass} cursor-pointer hover:brightness-105 ${
                        lvl === progress.currentLevel ? 'ring-3 ring-[#5c2a0a]' : ''
                      }`
                    : 'bg-[#e7dcbf] border-[#bfa982] text-[#a68f68] cursor-not-allowed'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="font-display font-bold text-xl leading-none">{lvl}</span>
                    <div className="flex items-center gap-0.5 mt-1">
                      {[1, 2, 3].map((s) => (
                        <StarIcon key={s} filled={stars >= s} className="w-3.5 h-3.5" />
                      ))}
                    </div>
                  </>
                ) : (
                  <Lock className="w-5 h-5 my-1.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
