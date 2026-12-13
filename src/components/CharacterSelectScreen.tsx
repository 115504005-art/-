import { useEffect, useState } from 'react';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { CharacterId, MarineCharacter } from '../types/game';
import { CHARACTERS, HERO_BACKDROP_IMAGE } from '../data/characters';
import { CreatureSvg } from './CreatureArtwork';

interface CharacterSelectScreenProps {
  onSelectAndStart: (character: MarineCharacter) => void;
}

export function CharacterSelectScreen({
  onSelectAndStart,
}: CharacterSelectScreenProps) {
  const [selectedId, setSelectedId] = useState<CharacterId>('turtle');
  const [heroLoaded, setHeroLoaded] = useState(true);

  const selectedCharacter =
    CHARACTERS.find((c) => c.id === selectedId) ?? CHARACTERS[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        onSelectAndStart(selectedCharacter);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSelectAndStart, selectedCharacter]);

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between">
      {/* Atmospheric Deep-Sea Backdrop */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {heroLoaded ? (
          <img
            src={HERO_BACKDROP_IMAGE}
            alt="深海海底太陽光束與珊瑚礁景觀"
            referrerPolicy="no-referrer"
            onError={() => setHeroLoaded(false)}
            className="w-full h-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#061830] via-[#040B16] to-[#08253A]" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,11,22,0.72) 0%, rgba(4,11,22,0.58) 45%, rgba(4,11,22,0.95) 100%)',
          }}
        />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs font-mono tracking-wider text-cyan-300/90">
          海洋守護者 · SDG 14 互動冒險體驗
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <svg
              viewBox="0 0 540 76"
              className="w-full max-w-lg h-auto overflow-visible"
              role="img"
              aria-label="海洋守護者：選擇你的海洋生物夥伴"
            >
              <defs>
                <linearGradient id="oceanTitle" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#E0F2FE" />
                  <stop offset="55%" stopColor="#22D3EE" />
                  <stop offset="100%" stopColor="#2DD4BF" />
                </linearGradient>
              </defs>
              <text
                x="0"
                y="46"
                fill="url(#oceanTitle)"
                fontSize="40"
                fontWeight="700"
                letterSpacing="1.5"
                fontFamily="Noto Sans TC, Outfit, sans-serif"
              >
                海洋守護者大冒險
              </text>
              <text
                x="2"
                y="72"
                fill="#94A3B8"
                fontSize="15"
                fontWeight="500"
                letterSpacing="1.2"
                fontFamily="Outfit, Noto Sans TC, sans-serif"
              >
                選擇海洋生物夥伴 · 挑戰四大關卡（體驗約 5～8 分鐘）
              </text>
            </svg>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 max-w-md">
            每位夥伴都擁有獨特的「遊戲專屬技能」，所有角色都能順利通關。選一隻你喜歡的海洋生物出發吧！
          </p>
        </div>

        {/* 6 Playable Character Cards */}
        <div
          role="radiogroup"
          aria-label="選擇海洋生物角色"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5"
        >
          {CHARACTERS.map((char) => {
            const isSelected = char.id === selectedId;
            return (
              <button
                key={char.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelectedId(char.id)}
                className={`group rounded-xl p-3.5 text-left border transition-all flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-[#0D2747]/95 border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.28)] -translate-y-0.5'
                    : 'bg-[#071426]/85 border-slate-700/80 hover:border-cyan-400/45 hover:bg-[#0B1D36]/90'
                }`}
              >
                <div className="aspect-[4/3] w-full rounded-lg bg-[#040B16]/80 border border-slate-800/80 p-2 flex items-center justify-center overflow-hidden">
                  <CreatureSvg
                    id={char.id}
                    className="w-full h-full transition-transform duration-200 group-hover:scale-105"
                  />
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base font-bold text-white">
                      {char.name}
                    </span>
                    {isSelected && (
                      <span className="text-[11px] font-mono text-cyan-300">
                        已選擇
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-cyan-300 font-medium truncate">
                    技能：{char.skill.name}
                  </div>
                  <div className="text-[11px] text-slate-400 line-clamp-2 leading-snug">
                    {char.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Character Spotlight + Skill Info + Start CTA */}
        <div className="rounded-xl bg-[#071426]/92 border border-cyan-400/25 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 flex-1">
            <div className="w-28 h-22 sm:w-32 sm:h-24 rounded-xl bg-[#040B16] border border-cyan-400/30 p-2 shrink-0 flex items-center justify-center">
              <CreatureSvg id={selectedCharacter.id} className="w-full h-full" />
            </div>

            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-white">
                  {selectedCharacter.name}
                </h1>
                <span className="text-xs font-mono text-cyan-300">
                  {selectedCharacter.englishName} ·{' '}
                  <em>{selectedCharacter.scientificName}</em>
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedCharacter.trait}（棲息地：{selectedCharacter.habitat}）
              </p>

              {/* Gameified Skill Box */}
              <div className="p-3 rounded-lg bg-[#040B16]/80 border border-cyan-400/25 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                <span className="flex items-center gap-1.5 font-bold text-cyan-300">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  遊戲專屬技能：{selectedCharacter.skill.name}
                </span>
                <span className="text-slate-200">
                  {selectedCharacter.skill.effectText}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  （冷卻 {selectedCharacter.skill.cooldownSec} 秒 · 虛構遊戲設定）
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectAndStart(selectedCharacter)}
            className="min-h-[54px] px-8 py-3.5 rounded-xl font-bold text-base flex items-center justify-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)]"
          >
            <Compass className="w-5 h-5" aria-hidden="true" />
            <span>化身「{selectedCharacter.name}」出發！</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 pb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          關卡順序：01 小百科問答 → 02 躲避石油危機 → 03 控制水溫 → 04 守護大作戰
        </span>
        <span>方向鍵 / WASD / 觸控滑動移動 · 空白鍵 / 技能鈕發動技能</span>
      </div>
    </main>
  );
}
