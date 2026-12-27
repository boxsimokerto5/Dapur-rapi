import { ArrowRight, Grid3X3, Lock, Play, RotateCcw, X } from 'lucide-react';
import { HudSnapshot, SavedProgress } from '../game/types';
import { StarIcon } from './GameIcons';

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
  onTitle: () => void;
}

export function PauseModal({ level, onResume, onReplay, onOpenLevels, onTitle }: PauseModalProps) {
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
            onClick={onTitle}
            className="w-full py-2 text-xs font-bold text-[#8c4718] hover:text-[#5c2a0a] cursor-pointer"
          >
            Kembali ke Judul
          </button>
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
