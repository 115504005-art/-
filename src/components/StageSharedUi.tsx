import {
  Heart,
  Sparkles,
  RotateCcw,
  Shield,
  ArrowRight,
  Pause,
  Play,
} from 'lucide-react';
import { DifficultyMode, MarineCharacter } from '../types/game';

interface HeartsDisplayProps {
  hp: number;
  maxHp: number;
}

export function HeartsDisplay({ hp, maxHp }: HeartsDisplayProps) {
  return (
    <div
      className="flex items-center gap-1.5"
      aria-label={`生命值 ${hp} / ${maxHp} 顆愛心`}
    >
      {Array.from({ length: maxHp }).map((_, idx) => {
        const filled = idx < hp;
        return (
          <Heart
            key={idx}
            className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-200 ${
              filled
                ? 'text-rose-400 fill-rose-400 scale-100'
                : 'text-slate-600 fill-slate-800/60 scale-90'
            }`}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}

interface SkillActionButtonProps {
  character: MarineCharacter;
  skillActiveRemaining: number;
  skillCooldownRemaining: number;
  disabled?: boolean;
  disabledReason?: string;
  onActivate: () => void;
}

export function SkillActionButton({
  character,
  skillActiveRemaining,
  skillCooldownRemaining,
  disabled = false,
  disabledReason,
  onActivate,
}: SkillActionButtonProps) {
  const isReady = skillActiveRemaining <= 0 && skillCooldownRemaining <= 0 && !disabled;
  const isActive = skillActiveRemaining > 0;

  return (
    <button
      type="button"
      disabled={!isReady}
      onClick={onActivate}
      className={`min-h-[54px] px-5 py-2.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all select-none ${
        disabled
          ? 'bg-slate-900/80 border-slate-700 text-slate-500 cursor-not-allowed'
          : isActive
            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-default'
            : isReady
              ? 'bg-cyan-500/20 hover:bg-cyan-400/30 border-cyan-300 text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,0.45)] cursor-pointer active:scale-[0.98]'
              : 'bg-[#040B16] border-slate-700 text-slate-400 cursor-not-allowed'
      }`}
    >
      <Sparkles
        className={`w-5 h-5 shrink-0 ${
          isReady ? 'text-cyan-300' : isActive ? 'text-emerald-300' : 'text-slate-500'
        }`}
        aria-hidden="true"
      />
      <div className="text-left leading-tight">
        <div className="flex items-center gap-2">
          <span>
            {character.skill.name}
            {!disabled && '（空白鍵）'}
          </span>
        </div>
        <div className="text-xs font-normal opacity-90 mt-0.5 tabular-nums">
          {disabled && disabledReason
            ? disabledReason
            : isActive
              ? `發動中 ${skillActiveRemaining.toFixed(1)}s`
              : isReady
                ? `${character.skill.effectText}（遊戲技能）`
                : `冷卻倒數 ${Math.ceil(skillCooldownRemaining)} 秒`}
        </div>
      </div>
    </button>
  );
}

interface FailureRetryPanelProps {
  stageName: string;
  failCount: number;
  difficultyMode: DifficultyMode;
  tipText: string;
  onRetrySameMode: () => void;
  onEnablePartnerMode: () => void;
}

export function FailureRetryPanel({
  stageName,
  failCount,
  difficultyMode,
  tipText,
  onRetrySameMode,
  onEnablePartnerMode,
}: FailureRetryPanelProps) {
  const showPartnerOffer = failCount >= 2 && difficultyMode === 'normal';

  return (
    <div className="mt-6 rounded-xl bg-[#0B1D36]/95 border border-amber-400/35 p-6 sm:p-8 space-y-5">
      <div className="space-y-2">
        <div className="text-xs font-mono text-amber-300">
          CHALLENGE INTERRUPTED · {stageName}
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white">
          別氣餒！海洋危機確實充滿挑戰，再試一次就能突破！
        </h2>
        <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
          {tipText}
        </p>
      </div>

      {showPartnerOffer && (
        <div className="p-5 rounded-xl bg-cyan-950/45 border border-cyan-400/40 space-y-3">
          <div className="flex items-center gap-2 text-cyan-200 font-bold text-base">
            <Shield className="w-5 h-5 text-cyan-300" aria-hidden="true" />
            <span>要開啟「海洋夥伴模式」嗎？</span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            開啟後一樣能完整通關、獲得成就與學習海洋保育知識，並獲得以下海洋夥伴協助：
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-cyan-100">
            <li>• 初始愛心增加至 4 顆</li>
            <li>• 障礙物移動速度降低 20%</li>
            <li>• 障礙物出現間隔更充裕（+25%）</li>
            <li>• 危險警告延長 1 秒、技能冷卻縮短 20%</li>
          </ul>
          <div className="pt-2">
            <button
              type="button"
              onClick={onEnablePartnerMode}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm sm:text-base flex items-center gap-2 cursor-pointer"
            >
              <span>開啟海洋夥伴模式並重新挑戰</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onRetrySameMode}
          className={`min-h-[48px] px-6 py-3 rounded-xl font-bold text-sm sm:text-base flex items-center gap-2 cursor-pointer ${
            showPartnerOffer
              ? 'bg-[#040B16] border border-slate-600 hover:border-cyan-400/50 text-slate-200'
              : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
          }`}
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>重新挑戰本關</span>
        </button>
      </div>
    </div>
  );
}

interface PauseControlButtonProps {
  isPaused: boolean;
  onToggle: () => void;
}

export function PauseControlButton({
  isPaused,
  onToggle,
}: PauseControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPaused ? '開始繼續遊戲' : '暫停遊戲'}
      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        isPaused
          ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-300 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.4)]'
          : 'bg-[#0B1D36] hover:bg-slate-800 border-cyan-400/40 text-cyan-200'
      }`}
    >
      {isPaused ? (
        <>
          <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          <span>開始遊戲</span>
        </>
      ) : (
        <>
          <Pause className="w-4 h-4" aria-hidden="true" />
          <span>暫停</span>
        </>
      )}
    </button>
  );
}

export function PauseOverlay({
  stageLabel,
  onResume,
}: {
  stageLabel: string;
  onResume: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="absolute inset-0 z-30 bg-[#040B16]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4"
    >
      <div className="text-xs font-mono tracking-wider text-cyan-300">
        PAUSED · {stageLabel}
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold text-white">遊戲已暫停</h2>
      <p className="text-sm text-slate-300">
        點擊下方「開始遊戲」按鈕即可從目前進度繼續挑戰！
      </p>
      <button
        type="button"
        onClick={onResume}
        className="min-h-[52px] px-8 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-base flex items-center gap-2 shadow-[0_0_24px_rgba(52,211,153,0.4)] cursor-pointer"
      >
        <Play className="w-5 h-5 fill-current" aria-hidden="true" />
        <span>開始遊戲</span>
      </button>
    </div>
  );
}
