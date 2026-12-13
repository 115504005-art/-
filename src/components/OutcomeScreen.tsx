import {
  RotateCcw,
  CheckCircle2,
  Award,
  Sparkles,
  Star,
} from 'lucide-react';
import { MarineCharacter, StageResults } from '../types/game';
import { CreatureSvg } from './CreatureArtwork';

interface OutcomeScreenProps {
  character: MarineCharacter;
  results: StageResults;
  onRestart: () => void;
}

export function OutcomeScreen({
  character,
  results,
  onRestart,
}: OutcomeScreenProps) {
  const totalScore =
    results.quizScore +
    results.oilScore +
    results.warmingScore +
    results.overfishingScore;

  const accuracyPct =
    results.quizTotalCount > 0
      ? Math.round(
          (results.quizCorrectFirstTry / results.quizTotalCount) * 100
        )
      : 100;

  const rescueCount = results.rescueSuccess ? 1 : 0;

  const guardianTier =
    totalScore >= 1350
      ? { stars: 5, title: '海洋守護大師', praise: '展現了頂尖的海洋知識與應變默契！' }
      : totalScore >= 1050
        ? { stars: 4, title: '海洋守護英雄', praise: '冷靜化解危機，是海洋生物最可靠的後盾！' }
        : totalScore >= 750
          ? { stars: 3, title: '海洋保育達人', praise: '成功完成四大挑戰，對海洋危機掌握十足！' }
          : totalScore >= 450
            ? { stars: 2, title: '海洋探索夥伴', praise: '勇敢前行不放棄，持續累積保育經驗！' }
            : { stars: 1, title: '海洋保育新秀', praise: '踏出守護大海的第一步，未來潛力無限！' };

  const badges = [
    {
      label: '小百科滿分達人',
      earned: results.quizCorrectFirstTry >= results.quizTotalCount,
    },
    {
      label: '潔淨海域零傷通關',
      earned: results.oilSurvived && results.oilRemainingHp >= 3,
    },
    {
      label: '冷靜降溫守護者',
      earned: results.warmingSafeRatio >= 75,
    },
    {
      label: '救援行動徽章',
      earned: results.rescueSuccess,
    },
    {
      label: '巨型漁網安全突圍',
      earned: results.giantNetEscaped,
    },
  ];

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Bright Vibrant Sunlit Ocean Celebratory Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-teal-300/45 bg-gradient-to-br from-sky-800/85 via-cyan-700/80 to-emerald-800/80 p-6 sm:p-8 shadow-[0_0_40px_rgba(45,212,191,0.22)]">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-20 left-10 w-64 h-64 rounded-full bg-teal-300/20 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-amber-200">
              <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>MISSION ACCOMPLISHED · BRIGHT OCEAN FUTURE</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow-sm">
              海洋保育需要大家來努力！！
            </h1>
            <p className="text-sm sm:text-base text-cyan-50/95 max-w-xl leading-relaxed">
              恭喜你陪伴「{character.name}」完成四大關卡！{guardianTier.praise}
            </p>
          </div>

          {/* Celebratory Animated Character */}
          <div className="shrink-0 flex flex-col items-center gap-2">
            <div className="w-36 h-28 sm:w-44 sm:h-32 rounded-2xl bg-sky-950/55 border-2 border-amber-300/55 p-2.5 flex items-center justify-center shadow-lg">
              <CreatureSvg
                id={character.id}
                className="w-full h-full animate-bounce [animation-duration:2.6s]"
              />
            </div>
            <span className="text-xs font-semibold text-amber-200">
              {character.name} 為你歡呼中！
            </span>
          </div>
        </div>
      </div>

      {/* Summary & Stats Sheet */}
      <article className="rounded-2xl bg-[#0B1D36]/92 border border-teal-400/35 p-6 sm:p-8 space-y-8">
        {/* Title & Core Metrics */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-700/70">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Star
                  key={idx}
                  className={`w-5 h-5 ${
                    idx < guardianTier.stars
                      ? 'text-amber-300 fill-amber-300'
                      : 'text-slate-600'
                  }`}
                  aria-hidden="true"
                />
              ))}
              <span className="ml-1.5 text-xs font-mono text-amber-200">
                {guardianTier.stars} 星守護榮譽
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
              <Award className="w-7 h-7 text-amber-300 shrink-0" aria-hidden="true" />
              <span>{guardianTier.title}</span>
            </h2>
            <p className="text-sm text-slate-300">
              守護夥伴：{character.name}（{character.englishName}）· 遊玩模式：
              {results.usedPartnerMode ? '海洋夥伴模式' : '標準探索模式'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#040B16]/85 border border-cyan-400/25">
              <div className="text-xs text-slate-400">總積分</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">
                {totalScore}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#040B16]/85 border border-cyan-400/25">
              <div className="text-xs text-slate-400">首次答對率</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
                {accuracyPct}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#040B16]/85 border border-cyan-400/25">
              <div className="text-xs text-slate-400">救援成功</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-cyan-300 tabular-nums">
                {rescueCount} 次
              </div>
            </div>
          </div>
        </div>

        {/* 4 Stages Performance Breakdown */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-cyan-200">四大關卡冒險成績</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#040B16]/75 border border-slate-700/70 space-y-1.5">
              <div className="text-xs font-mono text-cyan-400">
                第一關 · 小百科
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {results.quizScore} 分
              </div>
              <div className="text-xs text-slate-300">
                首次即答對 {results.quizCorrectFirstTry} / {results.quizTotalCount} 題
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#040B16]/75 border border-slate-700/70 space-y-1.5">
              <div className="text-xs font-mono text-cyan-400">
                第二關 · 石油危機
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {results.oilScore} 分
              </div>
              <div className="text-xs text-slate-300">
                剩餘愛心 {results.oilRemainingHp} 顆
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#040B16]/75 border border-slate-700/70 space-y-1.5">
              <div className="text-xs font-mono text-cyan-400">
                第三關 · 控制水溫
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {results.warmingScore} 分
              </div>
              <div className="text-xs text-slate-300">
                點擊降溫 {results.warmingTapCount} 次 · 安全率 {results.warmingSafeRatio}%
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#040B16]/75 border border-slate-700/70 space-y-1.5">
              <div className="text-xs font-mono text-cyan-400">
                第四關 · 守護大作戰
              </div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {results.overfishingScore} 分
              </div>
              <div className="text-xs text-slate-300">
                {results.rescueSuccess ? '成功解救小魚同伴' : '完成雙重巨網突圍'}
              </div>
            </div>
          </div>
        </div>

        {/* Achievement Badges */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-cyan-200">獲得成就徽章</h3>
          <div className="flex flex-wrap gap-2.5">
            {badges.map((b) => (
              <span
                key={b.label}
                className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-1.5 ${
                  b.earned
                    ? 'bg-emerald-950/55 border-emerald-400/55 text-emerald-200'
                    : 'bg-[#040B16]/50 border-slate-800 text-slate-500'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{b.label}</span>
              </span>
            ))}
          </div>
        </div>
      </article>

      <div className="flex justify-center pt-1 pb-6">
        <button
          type="button"
          onClick={onRestart}
          className="min-h-[52px] px-8 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base shadow-[0_0_24px_rgba(34,211,238,0.3)] flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" aria-hidden="true" />
          <span>換個角色再玩一次</span>
        </button>
      </div>
    </section>
  );
}
