import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DifficultyMode, GameStage, MarineCharacter } from '../types/game';
import { GAME_CONFIG } from '../config/gameConfig';
import { CreatureSvg } from './CreatureArtwork';

interface GameHudProps {
  stage: GameStage;
  character: MarineCharacter | null;
  difficultyMode: DifficultyMode;
  onRestart: () => void;
}

const STAGE_STEPS: { key: GameStage; num: string; label: string }[] = [
  { key: 'STAGE_1_QUIZ', num: '01', label: '海洋小百科' },
  { key: 'STAGE_2_OIL', num: '02', label: '躲避石油危機' },
  { key: 'STAGE_3_WARMING', num: '03', label: '控制水溫' },
  { key: 'STAGE_4_OVERFISHING', num: '04', label: '守護大作戰' },
  { key: 'OUTCOME', num: '05', label: '保育結算' },
];

export function GameHud({
  stage,
  character,
  difficultyMode,
  onRestart,
}: GameHudProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (stage === 'SELECT_CHARACTER') return null;

  const currentIdx = STAGE_STEPS.findIndex((s) => s.key === stage);
  const diffLabel = GAME_CONFIG.difficultyModifiers[difficultyMode].label;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-cyan-400/15 bg-[#040B16]/92 backdrop-blur-md no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Active Character Badge */}
          <div className="flex items-center gap-2.5 min-w-0">
            {character && (
              <div className="w-10 h-8 rounded-lg bg-[#0B1D36] border border-cyan-400/30 p-0.5 shrink-0 flex items-center justify-center">
                <CreatureSvg id={character.id} className="w-full h-full" />
              </div>
            )}
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-bold text-slate-100 truncate">
                {character ? character.name : '海洋守護者'}
              </div>
              <div className="text-[10px] font-mono text-cyan-300/90 truncate">
                {diffLabel}
              </div>
            </div>
          </div>

          {/* 5-Stage Progress Stepper */}
          <nav
            aria-label="遊戲關卡進度"
            className="hidden lg:flex items-center gap-1.5 text-xs"
          >
            {STAGE_STEPS.map((step, idx) => {
              const isActive = idx === currentIdx;
              const isDone = idx < currentIdx;
              return (
                <div key={step.key} className="flex items-center gap-1.5">
                  <span
                    className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : isDone
                          ? 'text-teal-300'
                          : 'text-slate-500'
                    }`}
                  >
                    <span className="font-mono tabular-nums mr-1">{step.num}</span>
                    {step.label}
                  </span>
                  {idx < STAGE_STEPS.length - 1 && (
                    <span className="text-slate-700" aria-hidden="true">
                      /
                    </span>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right HUD Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg bg-[#0B1D36] border border-slate-700/80 text-xs font-medium text-slate-300 hover:text-white hover:border-cyan-400/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>重選角色</span>
            </button>
          </div>
        </div>

        {/* Mobile Stepper */}
        <div className="lg:hidden px-4 pb-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/70 pt-1.5">
          <span>
            目前關卡：
            <strong className="text-cyan-300 ml-1">
              {STAGE_STEPS[currentIdx]?.num} {STAGE_STEPS[currentIdx]?.label}
            </strong>
          </span>
          <span className="font-mono tabular-nums">
            {currentIdx + 1} / {STAGE_STEPS.length}
          </span>
        </div>
      </header>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="restart-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm no-print"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0B1D36] border border-cyan-400/30 p-6 shadow-2xl">
            <h2
              id="restart-dialog-title"
              className="text-lg font-bold text-slate-100"
            >
              要回到角色選擇頁嗎？
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              返回角色選擇頁將會重置目前的關卡進度，讓你可以挑選其他海洋生物重新開始冒險。
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-600 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                繼續冒險
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onRestart();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-cyan-400 text-slate-950 text-sm font-bold hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                確認重選角色
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
