import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  BookOpenCheck,
  Lightbulb,
  Gamepad2,
  Sparkles,
  Heart,
} from 'lucide-react';
import { MarineCharacter } from '../types/game';
import { CreatureSvg, drawCreatureSprite } from './CreatureArtwork';
import { HeartsDisplay, SkillActionButton } from './StageSharedUi';
import { soundEngine } from '../utils/sound';

interface Stage1QuizProps {
  character: MarineCharacter;
  initialHearts: number;
  onComplete: (result: {
    quizScore: number;
    correctFirstTry: number;
  }) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C'] as const;

type Stage1Phase = 'QUIZ' | 'TUTORIAL';

export function Stage1Quiz({
  character,
  initialHearts,
  onComplete,
}: Stage1QuizProps) {
  const [phase, setPhase] = useState<Stage1Phase>('QUIZ');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState<number[]>([]);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [lastEarnedPoints, setLastEarnedPoints] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [correctFirstTry, setCorrectFirstTry] = useState(0);

  // Interactive 5-10s movement & skill tutorial state
  const [movedDone, setMovedDone] = useState(false);
  const [skillDone, setSkillDone] = useState(false);
  const [tutorialTimer, setTutorialTimer] = useState(8);
  const [skillActiveRem, setSkillActiveRem] = useState(0);
  const [skillCooldownRem, setSkillCooldownRem] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);
  const triggerSkillRef = useRef<(() => void) | null>(null);

  const questions = character.quiz;
  const currentQ = questions[questionIndex];
  const isLast = questionIndex === questions.length - 1;

  const handleSelectOption = (idx: number) => {
    if (solvedCurrent || wrongAttempts.includes(idx)) return;

    if (idx === currentQ.correctIndex) {
      soundEngine.playQuizFeedback(true);
      const isFirstTry = wrongAttempts.length === 0;
      const pts = isFirstTry ? 100 : 50;
      setQuizScore((prev) => prev + pts);
      if (isFirstTry) {
        setCorrectFirstTry((prev) => prev + 1);
      }
      setLastEarnedPoints(pts);
      setSolvedCurrent(true);
    } else {
      soundEngine.playQuizFeedback(false);
      setWrongAttempts((prev) => [...prev, idx]);
    }
  };

  const handleNextQuestion = () => {
    soundEngine.playBubbleClick();
    if (!isLast) {
      setQuestionIndex((prev) => prev + 1);
      setWrongAttempts([]);
      setSolvedCurrent(false);
      setLastEarnedPoints(0);
    } else {
      setPhase('TUTORIAL');
    }
  };

  // Interactive movement & skill tutorial loop
  useEffect(() => {
    if (phase !== 'TUTORIAL') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 300;
    const player = { x: W * 0.5, y: H * 0.55, vx: 0, vy: 0, radius: 26 };
    let totalMoved = 0;
    let skillActive = 0;
    let skillCooldown = 0;
    let elapsed = 0;
    let lastHudSync = 0;

    const activateSkill = () => {
      if (skillActive > 0 || skillCooldown > 0) return;
      skillActive = character.skill.durationSec;
      skillCooldown = character.skill.cooldownSec;
      soundEngine.playSkillActivate();
      setSkillDone(true);
    };
    triggerSkillRef.current = activateSkill;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
        ].includes(e.code)
      ) {
        e.preventDefault();
        keysRef.current.add(e.code);
        pointerTargetRef.current = null;
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) activateSkill();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      pointerTargetRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastNow = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsed += dt;

      if (skillActive > 0) skillActive = Math.max(0, skillActive - dt);
      else if (skillCooldown > 0) skillCooldown = Math.max(0, skillCooldown - dt);

      const speed =
        character.skill.id === 'dash' && skillActive > 0 ? 260 * 1.6 : 260;

      let dx = 0;
      let dy = 0;
      const k = keysRef.current;
      if (k.has('ArrowLeft') || k.has('KeyA')) dx -= 1;
      if (k.has('ArrowRight') || k.has('KeyD')) dx += 1;
      if (k.has('ArrowUp') || k.has('KeyW')) dy -= 1;
      if (k.has('ArrowDown') || k.has('KeyS')) dy += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        player.vx = (dx / len) * speed;
        player.vy = (dy / len) * speed;
      } else if (pointerTargetRef.current) {
        const pdx = pointerTargetRef.current.x - player.x;
        const pdy = pointerTargetRef.current.y - player.y;
        const dist = Math.hypot(pdx, pdy);
        if (dist > 6) {
          const step = Math.min(speed * 1.15, dist * 10);
          player.vx = (pdx / dist) * step;
          player.vy = (pdy / dist) * step;
        } else {
          player.vx = 0;
          player.vy = 0;
        }
      } else {
        player.vx *= 0.82;
        player.vy *= 0.82;
      }

      const prevX = player.x;
      const prevY = player.y;
      player.x = Math.max(36, Math.min(W - 36, player.x + player.vx * dt));
      player.y = Math.max(36, Math.min(H - 36, player.y + player.vy * dt));
      totalMoved += Math.hypot(player.x - prevX, player.y - prevY);

      if (totalMoved > 90) {
        setMovedDone(true);
      }

      if (elapsed - lastHudSync > 0.1) {
        lastHudSync = elapsed;
        setTutorialTimer(Math.max(0, Math.ceil(8 - elapsed)));
        setSkillActiveRem(skillActive);
        setSkillCooldownRem(skillCooldown);
      }

      // Draw practice water tank
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07223B');
      bg.addColorStop(1, '#040E1C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle guide grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 60; gx < W; gx += 60) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }

      const scaleMult =
        character.skill.id === 'shrink' && skillActive > 0 ? 0.6 : 1;
      const alpha =
        character.skill.id === 'dive' && skillActive > 0 ? 0.65 : 1;

      drawCreatureSprite(
        ctx,
        character.id,
        player.x,
        player.y,
        player.radius,
        elapsed,
        player.vx,
        player.vy,
        false,
        {
          skillActive: skillActive > 0,
          scaleMultiplier: scaleMult,
          alpha,
          ringColor: character.accentColor,
        }
      );

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      triggerSkillRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [phase, character]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerTargetRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono tracking-wider text-cyan-400">
            STAGE 01 · 難度 ★☆☆☆☆ · 認識與學習
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-50">
            第一關｜海洋生物小百科：{character.name}篇
          </h1>
        </div>

        <div className="flex items-center gap-4 px-4 py-2 rounded-xl bg-[#0B1D36] border border-cyan-400/20">
          <HeartsDisplay hp={initialHearts} maxHp={initialHearts} />
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-sm text-slate-300">
            百科積分：
            <strong className="font-mono text-lg text-amber-300 tabular-nums ml-1">
              {quizScore}
            </strong>
          </span>
        </div>
      </div>

      {phase === 'QUIZ' ? (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 Cols: Character or Scene Illustration */}
          <aside className="lg:col-span-4 rounded-xl bg-[#0B1D36]/85 border border-cyan-400/25 p-5 space-y-4">
            <div className="aspect-[4/3] rounded-xl bg-[#040B16] border border-cyan-400/20 overflow-hidden flex items-center justify-center p-3">
              {currentQ.sceneImagePath ? (
                <img
                  src={currentQ.sceneImagePath}
                  alt={currentQ.question}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <CreatureSvg id={character.id} className="w-full h-full" />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-xl font-bold text-white">
                  {character.name}
                </h2>
                <span className="text-xs font-mono text-cyan-300">
                  {currentQ.categoryLabel}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {character.trait}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-700/60 flex items-center gap-2 text-xs text-emerald-300">
              <Heart className="w-4 h-4 fill-rose-400 text-rose-400 shrink-0" aria-hidden="true" />
              <span>小百科不限時間、答錯不扣愛心！</span>
            </div>
          </aside>

          {/* Right 8 Cols: Question & Instant Feedback */}
          <div className="lg:col-span-8 rounded-xl bg-[#0B1D36]/85 border border-cyan-400/20 p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2 text-xs font-mono text-cyan-300">
              <span className="flex items-center gap-1.5">
                <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
                第 {questionIndex + 1} 題 · {currentQ.categoryLabel}
              </span>
              <span className="tabular-nums">
                {questionIndex + 1} / {questions.length}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
              {currentQ.question}
            </h2>

            <div className="space-y-3">
              {currentQ.options.map((optText, idx) => {
                const isWrongTried = wrongAttempts.includes(idx);
                const isThisCorrect = idx === currentQ.correctIndex;

                let btnClass =
                  'bg-[#040B16]/75 border-slate-700 hover:border-cyan-400/60 hover:bg-cyan-500/10 text-slate-100 cursor-pointer';

                if (solvedCurrent && isThisCorrect) {
                  btnClass =
                    'bg-emerald-950/60 border-emerald-400 text-emerald-100';
                } else if (isWrongTried) {
                  btnClass =
                    'bg-rose-950/40 border-rose-400/50 text-rose-200 opacity-75 cursor-not-allowed';
                } else if (solvedCurrent) {
                  btnClass =
                    'bg-[#040B16]/40 border-slate-800 text-slate-500 cursor-not-allowed';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={solvedCurrent || isWrongTried}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full min-h-[58px] p-4 rounded-xl border text-left flex items-center gap-3.5 transition-all ${btnClass}`}
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#0B1D36] border border-slate-600/80 font-mono text-sm font-bold flex items-center justify-center shrink-0 text-cyan-300">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm sm:text-base font-medium flex-1 leading-snug">
                      {optText}
                    </span>
                    {solvedCurrent && isThisCorrect && (
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-300 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {isWrongTried && (
                      <span className="text-xs font-medium text-rose-300 shrink-0">
                        再試一次！
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Wrong Attempt Hint */}
            {!solvedCurrent && wrongAttempts.length > 0 && (
              <div
                role="status"
                className="p-4 rounded-xl bg-amber-950/40 border border-amber-400/40 text-amber-100 text-sm flex items-start gap-2.5"
              >
                <Lightbulb
                  className="w-5 h-5 text-amber-300 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <strong className="font-bold text-amber-200">
                    再試一次！小提示：
                  </strong>
                  {currentQ.hint}
                </div>
              </div>
            )}

            {/* Correct Knowledge Explanation */}
            {solvedCurrent && (
              <div className="pt-4 border-t border-slate-700/60 space-y-4">
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-400/45 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm font-bold text-emerald-200">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      答對了！知識解鎖
                    </span>
                    <span className="font-mono tabular-nums text-amber-300">
                      +{lastEarnedPoints} 分
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {currentQ.explanation}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="w-full sm:w-auto min-h-[50px] px-7 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {isLast ? '完成問答！進行操作教學' : '下一題'}
                    </span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* 5-10s Interactive Movement & Skill Tutorial */
        <div className="mt-6 rounded-xl bg-[#0B1D36]/90 border border-cyan-400/30 p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                <Gamepad2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  行前操作熱身：熟悉移動與「{character.skill.name}」技能
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  試著用方向鍵 / WASD（或滑鼠／手指拖曳）游動，並按「空白鍵」或點擊技能鈕發動技能！
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span
                className={`px-3 py-1.5 rounded-lg border ${
                  movedDone
                    ? 'bg-emerald-950/50 border-emerald-400 text-emerald-200'
                    : 'bg-[#040B16] border-slate-700 text-slate-400'
                }`}
              >
                {movedDone ? '✓ 已完成移動測試' : '○ 移動角色試試看'}
              </span>
              <span
                className={`px-3 py-1.5 rounded-lg border ${
                  skillDone
                    ? 'bg-emerald-950/50 border-emerald-400 text-emerald-200'
                    : 'bg-[#040B16] border-slate-700 text-slate-400'
                }`}
              >
                {skillDone ? '✓ 已試用專屬技能' : '○ 發動一次技能'}
              </span>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-cyan-400/30 bg-[#040E1C]">
            <canvas
              ref={canvasRef}
              width={720}
              height={300}
              onPointerDown={handleCanvasPointer}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') {
                  handleCanvasPointer(e);
                }
              }}
              onPointerUp={() => {
                pointerTargetRef.current = null;
              }}
              className="w-full h-auto block touch-none select-none cursor-crosshair"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <SkillActionButton
              character={character}
              skillActiveRemaining={skillActiveRem}
              skillCooldownRemaining={skillCooldownRem}
              onActivate={() => triggerSkillRef.current?.()}
            />

            <button
              type="button"
              onClick={() =>
                onComplete({
                  quizScore,
                  correctFirstTry,
                })
              }
              disabled={!(movedDone && skillDone) && tutorialTimer > 0}
              className={`min-h-[52px] px-7 py-3 rounded-xl font-bold text-base flex items-center gap-2 transition-all whitespace-nowrap ${
                movedDone && skillDone || tutorialTimer === 0
                  ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer shadow-[0_0_24px_rgba(34,211,238,0.3)]'
                  : 'bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-5 h-5" aria-hidden="true" />
              <span>
                {movedDone && skillDone || tutorialTimer === 0
                  ? '熱身完成！前往第二關：黑色海洋危機'
                  : `請完成移動與技能測試（或 ${tutorialTimer}s 後解鎖）`}
              </span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
