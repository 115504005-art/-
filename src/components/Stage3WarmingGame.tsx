import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Play,
  RotateCcw,
  ThermometerSun,
  ShieldCheck,
  Sparkles,
  Hand,
  AlertTriangle,
} from 'lucide-react';
import { DifficultyMode, MarineCharacter } from '../types/game';
import { GAME_CONFIG } from '../config/gameConfig';
import { STAGE_EDUCATIONAL_DEBRIEFS } from '../data/characters';
import { drawCreatureSprite } from './CreatureArtwork';
import {
  HeartsDisplay,
  FailureRetryPanel,
  PauseControlButton,
  PauseOverlay,
} from './StageSharedUi';
import { soundEngine } from '../utils/sound';

interface Stage3WarmingGameProps {
  character: MarineCharacter;
  difficultyMode: DifficultyMode;
  onEnablePartnerMode: () => void;
  onComplete: (result: {
    survived: boolean;
    remainingHp: number;
    peakTemp: number;
    safeRatio: number;
    tapCount: number;
    score: number;
  }) => void;
}

type Phase = 'READY' | 'PLAYING' | 'FAILED' | 'DEBRIEF';

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface HeatBubble {
  x: number;
  y: number;
  vy: number;
  radius: number;
  alpha: number;
}

export function Stage3WarmingGame({
  character,
  difficultyMode,
  onEnablePartnerMode,
  onComplete,
}: Stage3WarmingGameProps) {
  const cfg = GAME_CONFIG.stage3Warming;
  const diff = GAME_CONFIG.difficultyModifiers[difficultyMode];

  const [phase, setPhase] = useState<Phase>('READY');
  const [failCount, setFailCount] = useState(0);
  const [hudTime, setHudTime] = useState(cfg.durationSec);
  const [hudHp, setHudHp] = useState(diff.initialHearts);
  const [hudTemp, setHudTemp] = useState(cfg.initialTemp);
  const [hudTaps, setHudTaps] = useState(0);
  const [hudScore, setHudScore] = useState(0);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [skillActiveRem, setSkillActiveRem] = useState(0);
  const [skillCooldownRem, setSkillCooldownRem] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [finalStats, setFinalStats] = useState({
    peakTemp: cfg.initialTemp,
    safeRatio: 100,
    tapCount: 0,
    score: 0,
    hp: diff.initialHearts,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerCoolTapRef = useRef<(() => void) | null>(null);
  const triggerSkillRef = useRef<(() => void) | null>(null);
  const isPausedRef = useRef(false);

  const togglePause = useCallback(() => {
    if (phase !== 'PLAYING') return;
    setIsPaused((prev) => {
      const next = !prev;
      isPausedRef.current = next;
      soundEngine.playBubbleClick();
      return next;
    });
  }, [phase]);

  const startRound = useCallback(() => {
    soundEngine.playSonarPing();
    isPausedRef.current = false;
    setIsPaused(false);
    setHudTime(cfg.durationSec);
    setHudHp(GAME_CONFIG.difficultyModifiers[difficultyMode].initialHearts);
    setHudTemp(cfg.initialTemp);
    setHudTaps(0);
    setHudScore(0);
    setPhaseBanner(null);
    setSkillActiveRem(0);
    setSkillCooldownRem(0);
    setPhase('PLAYING');
  }, [cfg.durationSec, cfg.initialTemp, difficultyMode]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = GAME_CONFIG.logicalWidth;
    const H = GAME_CONFIG.logicalHeight;
    const mod = GAME_CONFIG.difficultyModifiers[difficultyMode];

    const player = {
      x: W * 0.5,
      y: H * 0.52,
      bodyRadius: 34,
      hp: mod.initialHearts,
      invuln: 0,
      skillActive: 0,
      skillCooldown: 0,
      shieldCharges: 0,
    };

    let elapsed = 0;
    let waterTemp = cfg.initialTemp;
    let peakTemp = cfg.initialTemp;
    let safeTimeSec = 0;
    let tapCount = 0;
    let score = 0;
    let currentPhaseIdx = 0;
    let bannerTimer = 0;
    let shakeTimer = 0;
    let bubbleSpawnTimer = 0;
    let lastHudSync = 0;
    let finished = false;

    const ripples: Ripple[] = [];
    const heatBubbles: HeatBubble[] = [];

    const spawnRipple = (color: string, maxRadius = 155) => {
      ripples.push({
        x: player.x,
        y: player.y,
        radius: 26,
        maxRadius,
        life: 0.55,
        maxLife: 0.55,
        color,
      });
    };

    const applyCoolTap = () => {
      if (finished || isPausedRef.current) return;
      tapCount += 1;
      const coolAmount =
        cfg.coolPerTap * (character.skill.id === 'dash' && player.skillActive > 0 ? 1.4 : 1.0);
      waterTemp = Math.max(cfg.minTemp, waterTemp - coolAmount);
      score += 8;
      soundEngine.playBubbleClick();
      spawnRipple('#22D3EE', 150);
    };
    triggerCoolTapRef.current = applyCoolTap;

    const activateSkill = () => {
      if (
        finished ||
        isPausedRef.current ||
        player.skillActive > 0 ||
        player.skillCooldown > 0
      ) {
        return;
      }
      player.skillActive = character.skill.durationSec;
      player.skillCooldown = character.skill.cooldownSec * mod.cooldownMultiplier;
      if (character.skill.id === 'shield') {
        player.shieldCharges = 1;
      }
      // Instant small cooling burst on skill activation
      waterTemp = Math.max(cfg.minTemp, waterTemp - 0.8);
      soundEngine.playSkillActivate();
      spawnRipple(character.accentColor, 210);
    };
    triggerSkillRef.current = activateSkill;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!e.repeat && !finished) {
          e.preventDefault();
          setIsPaused((prev) => {
            const next = !prev;
            isPausedRef.current = next;
            return next;
          });
        }
        return;
      }
      if (isPausedRef.current) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          applyCoolTap();
        }
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) {
          activateSkill();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let lastNow = performance.now();

    const triggerOverheat = () => {
      waterTemp = cfg.resetTempOnDamage;
      if (player.skillActive > 0 && player.shieldCharges > 0) {
        player.shieldCharges = 0;
        player.skillActive = 0;
        player.invuln = 0.8;
        soundEngine.playShieldBlock();
        spawnRipple('#34D399', 220);
        return;
      }
      if (player.invuln > 0) return;

      player.hp -= 1;
      player.invuln = GAME_CONFIG.invulnerabilitySec;
      shakeTimer = 0.3;
      soundEngine.playHitDamage();
      spawnRipple('#EF4444', 200);

      if (player.hp <= 0) {
        finished = true;
        setHudHp(0);
        setHudTemp(Number(cfg.criticalTemp.toFixed(1)));
        setHudTaps(tapCount);
        setHudScore(score);
        setFailCount((prev) => prev + 1);
        setPhase('FAILED');
      }
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      if (!finished && !isPausedRef.current) {
        elapsed += dt;

        const phaseIdx = elapsed < 10 ? 0 : elapsed < 20 ? 1 : 2;
        if (phaseIdx !== currentPhaseIdx) {
          currentPhaseIdx = phaseIdx;
          const msg = cfg.phases[phaseIdx].alertText;
          if (msg) {
            setPhaseBanner(msg);
            bannerTimer = 3.2;
          }
        }
        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) setPhaseBanner(null);
        }

        const pCfg = cfg.phases[currentPhaseIdx];

        if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (player.skillActive > 0) {
          player.skillActive = Math.max(0, player.skillActive - dt);
          if (player.skillActive === 0) player.shieldCharges = 0;
        } else if (player.skillCooldown > 0) {
          player.skillCooldown = Math.max(0, player.skillCooldown - dt);
        }

        // Skill slows water warming while active
        const skillWarmFactor = player.skillActive > 0 ? 0.42 : 1.0;
        waterTemp +=
          pCfg.tempRisePerSec * mod.speedMultiplier * skillWarmFactor * dt;
        peakTemp = Math.max(peakTemp, waterTemp);

        if (waterTemp < cfg.warningTemp) {
          safeTimeSec += dt;
          score += 12 * dt;
        }

        if (waterTemp >= cfg.criticalTemp) {
          triggerOverheat();
          if (finished) return;
        }

        // Ambient rising heat bubbles based on temperature
        bubbleSpawnTimer -= dt;
        if (bubbleSpawnTimer <= 0) {
          const heatLevel = Math.max(0.2, (waterTemp - 25) / 7);
          heatBubbles.push({
            x: 40 + Math.random() * (W - 80),
            y: H + 15,
            vy: -(45 + heatLevel * 95 + Math.random() * 35),
            radius: 4 + Math.random() * 7,
            alpha: 0.25 + heatLevel * 0.45,
          });
          bubbleSpawnTimer = Math.max(0.06, 0.28 - heatLevel * 0.18);
        }

        for (let i = heatBubbles.length - 1; i >= 0; i--) {
          heatBubbles[i].y += heatBubbles[i].vy * dt;
          if (heatBubbles[i].y < -20) heatBubbles.splice(i, 1);
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.life -= dt;
          const progress = 1 - rp.life / rp.maxLife;
          rp.radius = 26 + (rp.maxRadius - 26) * progress;
          if (rp.life <= 0) ripples.splice(i, 1);
        }

        if (elapsed - lastHudSync > 0.08) {
          lastHudSync = elapsed;
          setHudTime(Math.max(0, Math.ceil(cfg.durationSec - elapsed)));
          setHudHp(player.hp);
          setHudTemp(Number(waterTemp.toFixed(1)));
          setHudTaps(tapCount);
          setHudScore(Math.round(score));
          setSkillActiveRem(player.skillActive);
          setSkillCooldownRem(player.skillCooldown);
        }

        if (elapsed >= cfg.durationSec) {
          finished = true;
          soundEngine.playStageClear();
          const ratio = Math.min(
            100,
            Math.round((safeTimeSec / cfg.durationSec) * 100)
          );
          const finalPts = Math.round(score) + player.hp * 30 + ratio * 2;
          setFinalStats({
            peakTemp: Number(peakTemp.toFixed(1)),
            safeRatio: ratio,
            tapCount,
            score: finalPts,
            hp: player.hp,
          });
          setHudTime(0);
          setHudHp(player.hp);
          setHudScore(finalPts);
          setPhase('DEBRIEF');
          return;
        }
      }

      // Render Ocean Canvas
      ctx.save();
      if (shakeTimer > 0) {
        const mag = 6 * (shakeTimer / 0.3);
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }

      const heatRatio = Math.min(
        1,
        Math.max(0, (waterTemp - 25.5) / (cfg.criticalTemp - 25.5))
      );
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      if (heatRatio > 0.65) {
        bg.addColorStop(0, '#3B1525');
        bg.addColorStop(0.55, '#1E1128');
        bg.addColorStop(1, '#090B1A');
      } else {
        bg.addColorStop(0, '#092B4A');
        bg.addColorStop(0.6, '#05172B');
        bg.addColorStop(1, '#030B16');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Coral silhouettes (bleach pale white when >= 30°C)
      const isWarmDanger = waterTemp >= cfg.warningTemp;
      ctx.fillStyle = isWarmDanger
        ? 'rgba(241, 245, 249, 0.36)'
        : 'rgba(20, 184, 166, 0.25)';
      for (let cx = 35; cx < W; cx += 92) {
        const ch = 28 + ((cx * 13) % 30);
        ctx.beginPath();
        ctx.arc(cx, H - 8, ch, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 26, H - 6, ch * 0.72, Math.PI, 0);
        ctx.fill();
      }

      // Heat bubbles
      for (const b of heatBubbles) {
        ctx.fillStyle = isWarmDanger
          ? `rgba(251, 146, 60, ${b.alpha})`
          : `rgba(56, 189, 248, ${b.alpha * 0.75})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cooling Ripples
      for (const rp of ripples) {
        const alpha = Math.max(0, rp.life / rp.maxLife);
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Center Character (gently bobbing; flashes when invuln)
      const hurtBlink =
        player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0;
      if (!hurtBlink) {
        const floatY = player.y + Math.sin(elapsed * 3.5) * 10;
        drawCreatureSprite(
          ctx,
          character.id,
          player.x,
          floatY,
          player.bodyRadius,
          elapsed,
          10,
          Math.cos(elapsed * 3.5) * 20,
          player.invuln > 1.0,
          {
            skillActive: player.skillActive > 0,
            ringColor:
              character.skill.id === 'shield' ? '#34D399' : character.accentColor,
          }
        );
      }

      // Live Prompt Text on Canvas
      ctx.fillStyle = isWarmDanger ? '#FDBA74' : '#BAE6FD';
      ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isWarmDanger
          ? '水溫超過 30°C 警戒線！快連按空白鍵降溫！'
          : '快速點擊「空白鍵」送出降溫水流，守住 30°C 以下！',
        W * 0.5,
        62
      );

      if (isWarmDanger) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
        ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
        ctx.fillText('珊瑚白化風險升高！', W * 0.5, H - 22);
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      triggerCoolTapRef.current = null;
      triggerSkillRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, character, difficultyMode, cfg]);

  const debrief = STAGE_EDUCATIONAL_DEBRIEFS.warming;
  const tempPct = Math.min(
    100,
    Math.max(
      0,
      ((hudTemp - cfg.minTemp) / (cfg.criticalTemp - cfg.minTemp)) * 100
    )
  );
  const isDangerTemp = hudTemp >= cfg.warningTemp;
  const skillReady = skillActiveRem <= 0 && skillCooldownRem <= 0;

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono tracking-wider text-cyan-400">
            STAGE 03 · 難度 ★★★☆☆ · 快速點擊控溫 · {diff.label}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50">
            第三關｜控制水溫警報
          </h1>
        </div>
        {phase === 'PLAYING' && (
          <PauseControlButton isPaused={isPaused} onToggle={togglePause} />
        )}
      </div>

      {phase === 'FAILED' && (
        <FailureRetryPanel
          stageName="第三關｜海洋升溫警報"
          failCount={failCount}
          difficultyMode={difficultyMode}
          tipText="操作提示：一直快速連按「空白鍵」（或點擊螢幕中央的降溫按鈕），就能把海水溫度壓回 30°C 以下；感覺熱浪太快時，按 E 鍵或點擊技能鈕減緩升溫！"
          onRetrySameMode={startRound}
          onEnablePartnerMode={() => {
            onEnablePartnerMode();
            setTimeout(() => startRound(), 0);
          }}
        />
      )}

      {(phase === 'READY' || phase === 'PLAYING') && (
        <div className="mt-5 rounded-xl bg-[#0B1D36]/90 border border-cyan-400/25 p-4 sm:p-5 space-y-4">
          {/* Top HUD */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center px-4 py-3 rounded-lg bg-[#040B16] border border-slate-800">
            <div className="md:col-span-6 flex flex-wrap items-center gap-3.5">
              <HeartsDisplay hp={hudHp} maxHp={diff.initialHearts} />
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-sm text-slate-300">
                倒數：
                <strong className="font-mono text-lg text-cyan-300 tabular-nums ml-1">
                  {hudTime}s
                </strong>
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-sm text-slate-300">
                點擊：
                <strong className="font-mono text-lg text-teal-300 tabular-nums ml-1">
                  {hudTaps}
                </strong>
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-sm text-slate-300">
                積分：
                <strong className="font-mono text-lg text-amber-300 tabular-nums ml-1">
                  {hudScore}
                </strong>
              </span>
            </div>

            {/* Water Temperature Gauge */}
            <div className="md:col-span-6 flex items-center gap-4">
              <div className="flex items-center gap-2 shrink-0">
                <ThermometerSun
                  className={`w-5 h-5 ${
                    isDangerTemp ? 'text-rose-400' : 'text-cyan-300'
                  }`}
                  aria-hidden="true"
                />
                <div className="text-xs leading-tight">
                  <div className="text-slate-400">
                    模擬水溫 (警戒 {cfg.warningTemp.toFixed(1)}°C)
                  </div>
                  <div
                    className={`font-mono text-lg font-bold tabular-nums ${
                      isDangerTemp ? 'text-rose-300' : 'text-cyan-200'
                    }`}
                  >
                    {hudTemp.toFixed(1)}°C
                  </div>
                </div>
              </div>

              <div className="flex-1 min-w-[150px]">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className={isDangerTemp ? 'text-rose-300 font-bold' : 'text-slate-300'}>
                    {isDangerTemp ? '過熱危機！' : '安全水溫範圍'}
                  </span>
                  <span className="font-mono text-slate-400">
                    危險上限 {cfg.criticalTemp.toFixed(0)}°C
                  </span>
                </div>
                <div className="relative h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                  {/* 30°C warning threshold marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-300 z-10"
                    style={{
                      left: `${
                        ((cfg.warningTemp - cfg.minTemp) /
                          (cfg.criticalTemp - cfg.minTemp)) *
                        100
                      }%`,
                    }}
                  />
                  <div
                    className={`h-full transition-all duration-100 ${
                      isDangerTemp ? 'bg-rose-500' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${tempPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {phaseBanner && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg bg-amber-950/75 border border-amber-400/50 text-amber-200 text-sm font-bold text-center"
            >
              {phaseBanner}
            </div>
          )}

          {isDangerTemp && phase === 'PLAYING' && (
            <div className="px-3.5 py-2 rounded-lg bg-rose-950/45 border border-rose-400/40 text-xs text-rose-200 flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
              <span>水溫超過 30.0°C 警戒線！達 32.0°C 會扣除 1 顆愛心，快連按空白鍵降溫！</span>
            </div>
          )}

          {/* 960x540 Canvas */}
          <div className="relative rounded-xl overflow-hidden border border-cyan-400/30 bg-[#040C19]">
            <canvas
              ref={canvasRef}
              width={GAME_CONFIG.logicalWidth}
              height={GAME_CONFIG.logicalHeight}
              onPointerDown={() => {
                if (phase === 'PLAYING' && !isPausedRef.current) {
                  triggerCoolTapRef.current?.();
                }
              }}
              className="w-full h-auto block touch-none select-none cursor-pointer"
            />

            {phase === 'READY' && (
              <div className="absolute inset-0 bg-[#040B16]/90 flex flex-col items-center justify-center p-5 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-orange-500/15 border border-orange-400/40 flex items-center justify-center text-orange-300">
                  <ThermometerSun className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  任務目標：快速點擊空白鍵，讓水溫不要上升！
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl text-xs sm:text-sm">
                  <div className="p-3 rounded-lg bg-[#0B1D36] border border-slate-700 flex items-start gap-2.5">
                    <Hand className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-white">快速點擊降溫</div>
                      <div className="text-slate-300">
                        連續按「空白鍵」（或點擊畫面／降溫鈕）降低水溫，撐過 30 秒熱浪！
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0B1D36] border border-slate-700 flex items-start gap-2.5">
                    <Sparkles className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-white">守護技能輔助</div>
                      <div className="text-slate-300">
                        按「E 鍵」或點擊技能鈕發動「{character.skill.name}」，可暫時減緩水溫上升！
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startRound}
                  className="min-h-[50px] px-8 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-5 h-5" aria-hidden="true" />
                  <span>開始控制水溫挑戰</span>
                </button>
              </div>
            )}

            {phase === 'PLAYING' && isPaused && (
              <PauseOverlay
                stageLabel="第三關｜控制水溫警報"
                onResume={togglePause}
              />
            )}
          </div>

          {/* Controls: Big Tap Cooling Button + E-key Skill Button */}
          {phase === 'PLAYING' && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
              <button
                type="button"
                disabled={isPaused}
                onClick={() => triggerCoolTapRef.current?.()}
                className="sm:col-span-7 min-h-[60px] px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-[0_0_24px_rgba(34,211,238,0.35)] active:scale-[0.98] transition-transform cursor-pointer select-none"
              >
                <Hand className="w-5 h-5" aria-hidden="true" />
                <span>快速連按「空白鍵」或點此降溫！</span>
              </button>

              <button
                type="button"
                disabled={!skillReady || isPaused}
                onClick={() => triggerSkillRef.current?.()}
                className={`sm:col-span-5 min-h-[60px] px-4 py-2.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all select-none ${
                  isPaused
                    ? 'bg-slate-900/80 border-slate-700 text-slate-500 cursor-not-allowed'
                    : skillActiveRem > 0
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 cursor-default'
                      : skillReady
                        ? 'bg-cyan-500/20 hover:bg-cyan-400/30 border-cyan-300 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.3)] cursor-pointer'
                        : 'bg-[#040B16] border-slate-700 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div className="text-left leading-tight">
                  <div>{character.skill.name}（E 鍵 / 點擊）</div>
                  <div className="text-xs font-normal opacity-90 mt-0.5 tabular-nums">
                    {isPaused
                      ? '遊戲暫停中'
                      : skillActiveRem > 0
                        ? `發動中 ${skillActiveRem.toFixed(1)}s（減緩升溫）`
                        : skillReady
                          ? '瞬間降溫並減緩升溫（遊戲技能）'
                          : `冷卻倒數 ${Math.ceil(skillCooldownRem)} 秒`}
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      )}

      {phase === 'DEBRIEF' && (
        <div className="mt-6 rounded-xl bg-[#0B1D36]/90 border border-cyan-400/30 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-700/70">
            <div className="flex items-center gap-3">
              <ShieldCheck
                className="w-8 h-8 text-emerald-300 shrink-0"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  過關成功！{character.name} 成功守住海水溫度 30 秒！
                </h2>
                <p className="text-sm text-slate-300 mt-0.5">
                  本關積分{' '}
                  <strong className="font-mono text-cyan-300 tabular-nums">
                    {finalStats.score}
                  </strong>{' '}
                  分 · 點擊降溫 {finalStats.tapCount} 次 · 安全水溫維持率{' '}
                  {finalStats.safeRatio}%（最高 {finalStats.peakTemp}°C）
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-orange-300">
              {debrief.title}
            </h3>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {debrief.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {debrief.impacts.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#040B16]/75 border border-slate-700/70 space-y-1.5"
                >
                  <div className="text-sm font-bold text-cyan-200">
                    0{idx + 1}. {item.title}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-400/30 text-sm text-cyan-100 leading-relaxed">
              <strong className="text-cyan-300">
                「{character.name}」面臨的暖化衝擊：
              </strong>
              {character.warmingImpactNote}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={startRound}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#040B16] border border-slate-600 hover:border-cyan-400/50 text-slate-200 font-medium text-sm flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>再玩一次</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onComplete({
                  survived: true,
                  remainingHp: finalStats.hp,
                  peakTemp: finalStats.peakTemp,
                  safeRatio: finalStats.safeRatio,
                  tapCount: finalStats.tapCount,
                  score: finalStats.score,
                })
              }
              className="min-h-[50px] px-7 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base flex items-center gap-2 cursor-pointer"
            >
              <span>前往第四關：躲避人類大作戰（高難度）</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
