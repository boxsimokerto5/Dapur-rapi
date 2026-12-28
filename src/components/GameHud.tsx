import { Lightbulb, Music, Pause, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot, PowerUpCounts } from '../game/types';
import { HammerIcon, MagicWandIcon, PadlockIcon, PinwheelIcon } from './GameIcons';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  bgmMuted: boolean;
  powerUps: PowerUpCounts;
  onUndo: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onPause: () => void;
  onHint: () => void;
  onRestart: () => void;
  onHammer: () => void;
  onShuffle: () => void;
  onMagic: () => void;
  onCancelPowerUp: () => void;
}

const MAGIC_UNLOCK_LEVEL = 5;

export function GameHud({
  hud,
  muted,
  bgmMuted,
  powerUps,
  onUndo,
  onToggleMute,
  onToggleBgm,
  onPause,
  onHint,
  onRestart,
  onHammer,
  onShuffle,
  onMagic,
  onCancelPowerUp,
}: GameHudProps) {
  const magicUnlocked = hud.level >= MAGIC_UNLOCK_LEVEL;
  const lowMoves = hud.movesLeft <= 6;
  const clearedItems = Math.max(0, hud.totalItems - hud.remainingItems);

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between pointer-events-none select-none">
      {/* Top Bar matching reference layout */}
      <header className="flex items-start justify-between px-4 pt-3 sm:px-6 sm:pt-4">
        {/* Left Controls: Undo + Pause */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onUndo}
            disabled={!hud.canUndo}
            aria-label="Urungkan Langkah"
            title="Urungkan (U)"
            className={`flex items-center justify-center w-11 h-11 rounded-xl border-2 border-b-4 shadow-md transition-transform cursor-pointer ${
              hud.canUndo
                ? 'bg-[#f39224] hover:bg-[#ffa238] active:translate-y-0.5 text-white border-[#8c4718]'
                : 'bg-[#fdf4d7]/65 text-[#9b6a46] border-[#a87c56] cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Jeda"
            title="Jeda (Esc)"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#d9388c] hover:bg-[#eb4b9f] active:translate-y-0.5 text-white border-2 border-b-4 border-[#7a174a] shadow-md transition-transform cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>

        {/* Center Level + Moves Counter */}
        <div className="flex flex-col items-center">
          <div className="font-display font-bold text-xl sm:text-2xl text-white leading-none game-stroke tabular-nums">
            Level {hud.level}
          </div>
          <div
            className={`mt-1.5 px-5 py-1 rounded-full font-display font-bold text-lg sm:text-xl leading-tight border-2 border-b-4 shadow-md tabular-nums whitespace-nowrap ${
              lowMoves
                ? 'bg-[#e03535] text-white border-[#7f1616]'
                : 'bg-[#f9d835] text-[#5c2a0a] border-[#8c4718]'
            }`}
          >
            {hud.movesLeft} Langkah
          </div>
          <div className="mt-1 px-3 py-0.5 rounded-full bg-[#fdf4d7]/95 border border-[#9b511e] text-[11px] sm:text-xs font-bold text-[#5c2a0a] tabular-nums shadow-sm whitespace-nowrap">
            {clearedItems}/{hud.totalItems} Barang · Skor {hud.score.toLocaleString('id-ID')}
          </div>
        </div>

        {/* Right Controls: Hint, Restart, Music, Mute */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onHint}
            aria-label="Petunjuk"
            title="Petunjuk (H)"
            className="hidden sm:flex items-center justify-center w-11 h-11 rounded-xl bg-[#f9d835] hover:bg-[#ffe14d] active:translate-y-0.5 text-[#5c2a0a] border-2 border-b-4 border-[#8c4718] shadow-md transition-transform cursor-pointer"
          >
            <Lightbulb className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Ulangi Level"
            title="Ulangi (R)"
            className="hidden sm:flex items-center justify-center w-11 h-11 rounded-xl bg-[#7c45a8] hover:bg-[#9156c2] active:translate-y-0.5 text-white border-2 border-b-4 border-[#431c61] shadow-md transition-transform cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onToggleBgm}
            aria-label={bgmMuted ? 'Nyalakan Musik' : 'Matikan Musik'}
            title={bgmMuted ? 'Nyalakan Musik (B)' : 'Matikan Musik (B)'}
            className={`flex items-center justify-center w-11 h-11 rounded-xl border-2 border-b-4 shadow-md transition-transform cursor-pointer ${
              bgmMuted
                ? 'bg-slate-500 hover:bg-slate-400 text-slate-100 border-slate-700'
                : 'bg-[#26a9e0] hover:bg-[#3cb9ef] text-white border-[#125d8a]'
            }`}
          >
            <Music className={`w-5 h-5 ${bgmMuted ? 'opacity-60' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Nyalakan Efek Suara' : 'Matikan Efek Suara'}
            title="Efek Suara (M)"
            className={`flex items-center justify-center w-11 h-11 rounded-xl border-2 border-b-4 shadow-md transition-transform cursor-pointer ${
              muted
                ? 'bg-slate-500 hover:bg-slate-400 text-slate-100 border-slate-700'
                : 'bg-[#43b047] hover:bg-[#53c458] text-white border-[#226624]'
            }`}
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Floating match/combo toast */}
      {hud.toastText && hud.toastNonce > 0 && (
        <div
          key={hud.toastNonce}
          className="fixed left-1/2 top-[22%] pointer-events-none font-display font-bold text-2xl sm:text-3xl text-amber-300 game-stroke whitespace-nowrap animate-toast-float"
        >
          {hud.toastText}
        </div>
      )}

      {/* Bottom Power-up Dock matching reference screenshot */}
      <footer className="flex flex-col items-center gap-2 pb-4 sm:pb-5 px-4">
        {hud.powerUpMode === 'HAMMER' && (
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl bg-rose-600 text-white font-semibold text-sm shadow-lg pointer-events-auto border-b-2 border-rose-900">
            <span>Ketuk barang dapur untuk pecahkan 3 sekaligus</span>
            <button
              type="button"
              onClick={onCancelPowerUp}
              className="px-2.5 py-0.5 rounded-lg bg-rose-800 hover:bg-rose-900 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}

        {hud.boardFullNoMatch && hud.powerUpMode === 'NONE' && (
          <div className="px-4 py-1.5 rounded-xl bg-amber-500 text-amber-950 font-bold text-sm shadow-lg border-b-2 border-amber-800">
            Rak penuh! Gunakan Kincir Acak atau Palu
          </div>
        )}

        <div className="flex items-center justify-center gap-4 sm:gap-5 pointer-events-auto">
          {/* Hammer Power-Up */}
          <button
            type="button"
            onClick={onHammer}
            disabled={powerUps.hammer <= 0 && hud.powerUpMode !== 'HAMMER'}
            aria-label="Palu Pemecah"
            className={`relative flex flex-col items-center justify-center w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] rounded-2xl border-[3px] border-b-[6px] shadow-[0_8px_16px_rgba(48,22,4,0.34)] transition-transform cursor-pointer ${
              hud.powerUpMode === 'HAMMER'
                ? 'bg-[#e03535] border-[#7f1616] -translate-y-1'
                : powerUps.hammer > 0
                ? 'bg-[#f9d835] hover:bg-[#ffe14d] active:translate-y-0.5 border-[#8c4718]'
                : 'bg-[#e7dcbf] border-[#a88d64] opacity-65 cursor-not-allowed'
            }`}
          >
            <HammerIcon className="w-11 h-11" />
            <span className="absolute -bottom-2 -right-2 min-w-[26px] h-[26px] px-1 rounded-full bg-[#f39224] border-2 border-[#6b310b] text-white font-display font-bold text-sm leading-[22px] text-center tabular-nums shadow">
              {powerUps.hammer}
            </span>
          </button>

          {/* Pinwheel Shuffle Power-Up */}
          <button
            type="button"
            onClick={onShuffle}
            disabled={powerUps.shuffle <= 0}
            aria-label="Kincir Acak"
            className={`relative flex flex-col items-center justify-center w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] rounded-2xl border-[3px] border-b-[6px] shadow-[0_8px_16px_rgba(48,22,4,0.34)] transition-transform cursor-pointer ${
              powerUps.shuffle > 0
                ? 'bg-[#26a9e0] hover:bg-[#3cb9ef] active:translate-y-0.5 border-[#125d8a]'
                : 'bg-[#e7dcbf] border-[#a88d64] opacity-65 cursor-not-allowed'
            }`}
          >
            <PinwheelIcon className="w-11 h-11" />
            <span className="absolute -bottom-2 -right-2 min-w-[26px] h-[26px] px-1 rounded-full bg-[#f39224] border-2 border-[#6b310b] text-white font-display font-bold text-sm leading-[22px] text-center tabular-nums shadow">
              {powerUps.shuffle}
            </span>
          </button>

          {/* Magic Auto-Match (Unlocks at Level 5, just like screenshot!) */}
          <button
            type="button"
            onClick={onMagic}
            disabled={!magicUnlocked || powerUps.magic <= 0}
            aria-label={magicUnlocked ? 'Sapu Ajaib' : `Terbuka di Level ${MAGIC_UNLOCK_LEVEL}`}
            className={`relative flex flex-col items-center justify-center w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] rounded-2xl border-[3px] border-b-[6px] shadow-[0_8px_16px_rgba(48,22,4,0.34)] transition-transform ${
              !magicUnlocked
                ? 'bg-[#f39224] border-[#8c4718] cursor-not-allowed'
                : powerUps.magic > 0
                ? 'bg-[#d9388c] hover:bg-[#eb4b9f] active:translate-y-0.5 border-[#7a174a] cursor-pointer'
                : 'bg-[#e7dcbf] border-[#a88d64] opacity-65 cursor-not-allowed'
            }`}
          >
            {magicUnlocked ? (
              <>
                <MagicWandIcon className="w-11 h-11" />
                <span className="absolute -bottom-2 -right-2 min-w-[26px] h-[26px] px-1 rounded-full bg-[#f9d835] border-2 border-[#6b310b] text-[#5c2a0a] font-display font-bold text-sm leading-[22px] text-center tabular-nums shadow">
                  {powerUps.magic}
                </span>
              </>
            ) : (
              <>
                <PadlockIcon className="w-10 h-10" />
                <span className="absolute -bottom-2.5 px-2 py-0.5 rounded-full bg-[#f9d835] border-2 border-[#6b310b] text-[#5c2a0a] font-display font-bold text-[11px] leading-none whitespace-nowrap shadow">
                  Lvl {MAGIC_UNLOCK_LEVEL}
                </span>
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
