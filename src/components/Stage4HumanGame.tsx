import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Play,
  RotateCcw,
  Anchor,
  ShieldCheck,
  Keyboard,
  PhoneCall,
} from 'lucide-react';
import { DifficultyMode, MarineCharacter } from '../types/game';
import { GAME_CONFIG } from '../config/gameConfig';
import { STAGE_EDUCATIONAL_DEBRIEFS } from '../data/characters';
import {
  CompanionFishSvg,
  drawCompanionFishSprite,
  drawCreatureSprite,
} from './CreatureArtwork';
import {
  HeartsDisplay,
  SkillActionButton,
  FailureRetryPanel,
  PauseControlButton,
  PauseOverlay,
} from './StageSharedUi';
import { soundEngine } from '../utils/sound';

interface Stage4HumanGameProps {
  character: MarineCharacter;
  difficultyMode: DifficultyMode;
  onEnablePartnerMode: () => void;
  onComplete: (result: {
    survived: boolean;
    remainingHp: number;
    score: number;
    giantNetEscaped: boolean;
    rescueSuccess: boolean;
  }) => void;
}

type Phase = 'READY' | 'PLAYING' | 'FAILED' | 'DEBRIEF';

interface HookGroup {
  id: number;
  kind: 'hooks';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hooksYOffsets: number[];
  hookXOffsets: number[];
  radius: number;
}

interface TrawlNet {
  id: number;
  kind: 'trawl';
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  telegraph: number;
}

interface GhostNet {
  id: number;
  kind: 'ghost';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  telegraph: number;
}

interface OilPatch {
  id: number;
  kind: 'slick';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

type Stage4Hazard = HookGroup | TrawlNet | GhostNet | OilPatch;

interface RescueTarget {
  active: boolean;
  completed: boolean;
  celebrationTimer: number;
  x: number;
  y: number;
  progressSec: number;
  lifeLeft: number;
}

interface GiantNetState {
  waveIndex: 0 | 1 | 2;
  phase: 'IDLE' | 'WARNING' | 'ACTIVE' | 'CLEARED';
  warningTimer: number;
  x: number;
  width: number;
  gapTop: number;
  gapHeight: number;
  speed: number;
}

interface TrappedState {
  active: boolean;
  taps: number;
  timeLeft: number;
  netId: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export function Stage4HumanGame({
  character,
  difficultyMode,
  onEnablePartnerMode,
  onComplete,
}: Stage4HumanGameProps) {
  const cfg = GAME_CONFIG.stage4Overfishing;
  const diff = GAME_CONFIG.difficultyModifiers[difficultyMode];

  const [phase, setPhase] = useState<Phase>('READY');
  const [failCount, setFailCount] = useState(0);
  const [hudTime, setHudTime] = useState(cfg.durationSec);
  const [hudHp, setHudHp] = useState(diff.initialHearts);
  const [hudScore, setHudScore] = useState(0);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [skillActiveRem, setSkillActiveRem] = useState(0);
  const [skillCooldownRem, setSkillCooldownRem] = useState(0);
  const [trappedUi, setTrappedUi] = useState<{
    active: boolean;
    taps: number;
    timeLeft: number;
  }>({ active: false, taps: 0, timeLeft: cfg.ghostNetEscapeTimeSec });
  const [rescueNotice, setRescueNotice] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [finalSummary, setFinalSummary] = useState({
    score: 0,
    hp: diff.initialHearts,
    giantNetEscaped: false,
    rescueSuccess: false,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);
  const triggerSkillRef = useRef<(() => void) | null>(null);
  const triggerEscapeTapRef = useRef<(() => void) | null>(null);
  const isPausedRef = useRef(false);

  const togglePause = useCallback(() => {
    if (phase !== 'PLAYING') return;
    setIsPaused((prev) => {
      const next = !prev;
      isPausedRef.current = next;
      if (next) {
        keysRef.current.clear();
        pointerTargetRef.current = null;
      }
      soundEngine.playBubbleClick();
      return next;
    });
  }, [phase]);

  const startRound = useCallback(() => {
    soundEngine.playSonarPing();
    isPausedRef.current = false;
    setIsPaused(false);
    keysRef.current.clear();
    pointerTargetRef.current = null;
    setHudTime(cfg.durationSec);
    setHudHp(GAME_CONFIG.difficultyModifiers[difficultyMode].initialHearts);
    setHudScore(0);
    setPhaseBanner(null);
    setRescueNotice(null);
    setSkillActiveRem(0);
    setSkillCooldownRem(0);
    setTrappedUi({
      active: false,
      taps: 0,
      timeLeft: cfg.ghostNetEscapeTimeSec,
    });
    setPhase('PLAYING');
  }, [cfg.durationSec, cfg.ghostNetEscapeTimeSec, difficultyMode]);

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
      x: W * 0.24,
      y: H * 0.5,
      vx: 0,
      vy: 0,
      bodyRadius: GAME_CONFIG.playerBodyRadius,
      hp: mod.initialHearts,
      invuln: 0,
      slowTimer: 0,
      skillActive: 0,
      skillCooldown: 0,
      shieldCharges: 0,
    };

    const trapped: TrappedState = {
      active: false,
      taps: 0,
      timeLeft: cfg.ghostNetEscapeTimeSec,
      netId: -1,
    };

    const rescue: RescueTarget = {
      active: false,
      completed: false,
      celebrationTimer: 0,
      x: W * 0.55,
      y: H * 0.35,
      progressSec: 0,
      lifeLeft: 14,
    };

    // High-difficulty: 2 sequential giant fishing nets in 40-50s, both guaranteed passable (>= 145px gap)
    const gapHeight = Math.max(
      H * (1 - cfg.giantNetHeightRatio),
      player.bodyRadius * 2 * 2.4
    );

    const giantNet: GiantNetState = {
      waveIndex: 0,
      phase: 'IDLE',
      warningTimer: cfg.giantNetWarningSec + mod.warningExtraSec,
      x: W + 60,
      width: 62,
      gapTop: 86,
      gapHeight,
      speed: 245 * mod.speedMultiplier,
    };

    let elapsed = 0;
    let score = 0;
    let nextId = 1;
    let currentPhaseIdx = 0;
    let bannerTimer = 0;
    let hookTimer = 0.85;
    let trawlTimer = 3.2;
    let ghostTimer = 4.2;
    let oilTimer = 2.6;
    let rescueSpawned = false;
    let giantNetsClearedCount = 0;
    let hitstopTimer = 0;
    let shakeTimer = 0;
    let lastHudSync = 0;
    let finished = false;

    const hazards: Stage4Hazard[] = [];
    const particles: Particle[] = [];

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 140;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45,
          maxLife: 0.45,
          color,
          size: 2.5 + Math.random() * 3,
        });
      }
    };

    const applyDamage = () => {
      if (player.invuln > 0) return;
      if (player.skillActive > 0 && player.shieldCharges > 0) {
        player.shieldCharges = 0;
        player.skillActive = 0;
        player.invuln = 0.7;
        soundEngine.playShieldBlock();
        spawnParticles(player.x, player.y, '#34D399', 16);
        return;
      }

      player.hp -= 1;
      player.invuln = GAME_CONFIG.invulnerabilitySec;
      hitstopTimer = 0.055;
      shakeTimer = 0.28;
      soundEngine.playHitDamage();
      spawnParticles(player.x, player.y, '#EF4444', 16);

      if (player.hp <= 0) {
        finished = true;
        trapped.active = false;
        setTrappedUi({ active: false, taps: 0, timeLeft: 0 });
        setHudHp(0);
        setHudScore(score);
        setFailCount((prev) => prev + 1);
        setPhase('FAILED');
      }
    };

    const handleEscapeTap = () => {
      if (!trapped.active || finished || isPausedRef.current) return;
      trapped.taps += 1;
      soundEngine.playBubbleClick();
      spawnParticles(player.x, player.y, '#38BDF8', 6);
      if (trapped.taps >= cfg.ghostNetRequiredTaps) {
        trapped.active = false;
        player.invuln = 1.1;
        score += 50;
        soundEngine.playCollectOrb();
        spawnParticles(player.x, player.y, '#34D399', 18);
        setTrappedUi({
          active: false,
          taps: 0,
          timeLeft: cfg.ghostNetEscapeTimeSec,
        });
      } else {
        setTrappedUi({
          active: true,
          taps: trapped.taps,
          timeLeft: trapped.timeLeft,
        });
      }
    };
    triggerEscapeTapRef.current = handleEscapeTap;

    const activateSkill = () => {
      if (
        finished ||
        isPausedRef.current ||
        trapped.active ||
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
      soundEngine.playSkillActivate();
      spawnParticles(player.x, player.y, character.accentColor, 14);
    };
    triggerSkillRef.current = activateSkill;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!e.repeat && !finished) {
          e.preventDefault();
          setIsPaused((prev) => {
            const next = !prev;
            isPausedRef.current = next;
            if (next) {
              keysRef.current.clear();
              pointerTargetRef.current = null;
            }
            return next;
          });
        }
        return;
      }
      if (isPausedRef.current) return;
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
        if (!e.repeat) {
          if (trapped.active) {
            handleEscapeTap();
          } else {
            activateSkill();
          }
        }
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

      if (!isPausedRef.current) {
        if (hitstopTimer > 0) {
          hitstopTimer -= dt;
        } else if (!finished) {
          elapsed += dt;

        const phaseIdx =
          elapsed < 15 ? 0 : elapsed < 30 ? 1 : elapsed < 40 ? 2 : 3;
        if (phaseIdx !== currentPhaseIdx) {
          currentPhaseIdx = phaseIdx;
          const msg = cfg.phases[phaseIdx].alertText;
          if (msg) {
            setPhaseBanner(msg);
            bannerTimer = 3.5;
          }
        }
        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) setPhaseBanner(null);
        }

        const pCfg = cfg.phases[currentPhaseIdx];

        if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
        if (player.slowTimer > 0) {
          player.slowTimer = Math.max(0, player.slowTimer - dt);
        }
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

        if (player.skillActive > 0) {
          player.skillActive = Math.max(0, player.skillActive - dt);
          if (player.skillActive === 0) player.shieldCharges = 0;
        } else if (player.skillCooldown > 0) {
          player.skillCooldown = Math.max(0, player.skillCooldown - dt);
        }

        if (trapped.active) {
          trapped.timeLeft -= dt;
          if (trapped.timeLeft <= 0) {
            trapped.active = false;
            setTrappedUi({
              active: false,
              taps: 0,
              timeLeft: cfg.ghostNetEscapeTimeSec,
            });
            applyDamage();
            if (finished) return;
          }
        }

        // Movement
        let moveSpeed = GAME_CONFIG.playerBaseSpeed;
        if (player.slowTimer > 0) moveSpeed *= 0.78;
        if (character.skill.id === 'dash' && player.skillActive > 0) {
          moveSpeed *= 1.6;
        }
        if (trapped.active) moveSpeed *= 0.1;

        let dx = 0;
        let dy = 0;
        const k = keysRef.current;
        if (k.has('ArrowLeft') || k.has('KeyA')) dx -= 1;
        if (k.has('ArrowRight') || k.has('KeyD')) dx += 1;
        if (k.has('ArrowUp') || k.has('KeyW')) dy -= 1;
        if (k.has('ArrowDown') || k.has('KeyS')) dy += 1;

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          player.vx = (dx / len) * moveSpeed;
          player.vy = (dy / len) * moveSpeed;
        } else if (pointerTargetRef.current) {
          const pdx = pointerTargetRef.current.x - player.x;
          const pdy = pointerTargetRef.current.y - player.y;
          const dist = Math.hypot(pdx, pdy);
          if (dist > 6) {
            const step = Math.min(moveSpeed * 1.15, dist * 10);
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

        player.x = Math.max(
          player.bodyRadius + 14,
          Math.min(W - player.bodyRadius - 14, player.x + player.vx * dt)
        );
        player.y = Math.max(
          player.bodyRadius + 36,
          Math.min(H - player.bodyRadius - 14, player.y + player.vy * dt)
        );

        // Side Rescue Mission with Companion Blue Fish Image
        if (!rescueSpawned && elapsed >= cfg.rescueSpawnSec) {
          rescueSpawned = true;
          rescue.active = true;
          rescue.x = player.x > W * 0.5 ? W * 0.34 : W * 0.66;
          rescue.y = H * 0.46;
          rescue.lifeLeft = 14;
          setRescueNotice(
            '發現受困小魚同伴！靠近停留 2 秒協助解救通報（+150 分）'
          );
        }

        if (rescue.active && !rescue.completed) {
          rescue.lifeLeft -= dt;
          const distToRescue = Math.hypot(
            player.x - rescue.x,
            player.y - rescue.y
          );
          if (distToRescue < 82) {
            rescue.progressSec += dt;
            if (rescue.progressSec >= cfg.rescueHoldSec) {
              rescue.completed = true;
              rescue.active = false;
              rescue.celebrationTimer = 2.6;
              score += cfg.rescueBonusPoints;
              soundEngine.playStageClear();
              spawnParticles(rescue.x, rescue.y, '#34D399', 24);
              setRescueNotice(
                '成功解救小魚同伴！+150 分 · 獲得「救援行動徽章」'
              );
            }
          } else {
            rescue.progressSec = Math.max(0, rescue.progressSec - dt * 0.4);
          }

          if (rescue.lifeLeft <= 0 && !rescue.completed) {
            rescue.active = false;
            setRescueNotice(null);
          }
        } else if (rescue.celebrationTimer > 0) {
          rescue.celebrationTimer -= dt;
          rescue.x += 120 * dt;
          rescue.y -= 28 * dt;
        }

        // High-Difficulty Double Giant Fishing Net Gauntlet (40-50s)
        if (elapsed >= cfg.giantNetStartSec) {
          if (giantNet.phase === 'IDLE') {
            giantNet.waveIndex = 1;
            giantNet.phase = 'WARNING';
            giantNet.warningTimer = cfg.giantNetWarningSec + mod.warningExtraSec;
            giantNet.gapTop = 74 + Math.random() * 75;
            giantNet.x = W + 40;
          } else if (giantNet.phase === 'WARNING') {
            giantNet.warningTimer -= dt;
            if (giantNet.warningTimer <= 0) {
              giantNet.phase = 'ACTIVE';
              soundEngine.playSonarPing();
            }
          } else if (giantNet.phase === 'ACTIVE') {
            giantNet.x -= giantNet.speed * dt;
            const hitboxR =
              player.bodyRadius *
              GAME_CONFIG.playerHitboxRatio *
              (character.skill.id === 'shrink' && player.skillActive > 0
                ? 0.6
                : 1);

            const overlapsX =
              player.x + hitboxR > giantNet.x &&
              player.x - hitboxR < giantNet.x + giantNet.width;

            if (overlapsX) {
              const inSafeExit =
                player.y - hitboxR >= giantNet.gapTop &&
                player.y + hitboxR <= giantNet.gapTop + giantNet.gapHeight;
              if (!inSafeExit) {
                applyDamage();
                if (finished) return;
              }
            }

            if (giantNet.x + giantNet.width < 0) {
              giantNetsClearedCount += 1;
              score += Math.round(cfg.giantNetClearPoints * 0.5);
              soundEngine.playCollectOrb();

              if (giantNet.waveIndex === 1 && elapsed < cfg.durationSec - 3.2) {
                giantNet.waveIndex = 2;
                giantNet.phase = 'WARNING';
                giantNet.warningTimer = 1.6 + mod.warningExtraSec * 0.6;
                giantNet.gapTop = H - giantNet.gapHeight - 55 - Math.random() * 55;
                giantNet.x = W + 40;
                giantNet.speed = 265 * mod.speedMultiplier;
                setPhaseBanner('第二道巨型漁網緊接來襲！出口轉移至下方！');
                bannerTimer = 2.4;
              } else {
                giantNet.phase = 'CLEARED';
                setPhaseBanner('太神了！成功突破雙重巨型漁網防線！');
                bannerTimer = 2.8;
              }
            }
          }
        }

        // Spawn hazards (hooks continue sparsely until 42.5s for extra challenge)
        if (elapsed < 42.5) {
          hookTimer -= dt;
          if (hookTimer <= 0 && hazards.length < pCfg.maxObstacles) {
            const count = Math.random() < 0.4 ? 2 : 3;
            let baseX = 110 + Math.random() * (W - 220);
            if (Math.abs(baseX - player.x) < 110 && player.y < 150) {
              baseX = player.x < W * 0.5 ? W * 0.72 : W * 0.28;
            }
            const xOffsets =
              count === 2 ? [-52, 52] : [-95, 0, 95];
            const yOffsets =
              count === 2 ? [0, 34] : [0, 42, 16];
            hazards.push({
              id: nextId++,
              kind: 'hooks',
              x: baseX,
              y: -50,
              vx: (Math.random() - 0.5) * 48,
              vy: pCfg.obstacleSpeed * 0.85 * mod.speedMultiplier,
              hookXOffsets: xOffsets,
              hooksYOffsets: yOffsets,
              radius: 18,
            });
            hookTimer = pCfg.hookIntervalSec * mod.intervalMultiplier;
          }
        }

        if (elapsed < cfg.giantNetStartSec) {
          if (pCfg.trawlIntervalSec < 100) {
            trawlTimer -= dt;
            if (trawlTimer <= 0 && hazards.length < pCfg.maxObstacles) {
              const trawlH = 160;
              const ty = H - trawlH - 18 - Math.random() * 90;
              hazards.push({
                id: nextId++,
                kind: 'trawl',
                x: W + 20,
                y: ty,
                width: 125,
                height: trawlH,
                vx: -pCfg.obstacleSpeed * 1.25 * mod.speedMultiplier,
                telegraph: cfg.trawlWarningSec + mod.warningExtraSec,
              });
              trawlTimer = pCfg.trawlIntervalSec * mod.intervalMultiplier;
            }
          }

          if (pCfg.ghostIntervalSec < 100) {
            ghostTimer -= dt;
            if (ghostTimer <= 0 && hazards.length < pCfg.maxObstacles) {
              let gx = 120 + Math.random() * (W - 240);
              let gy = 100 + Math.random() * (H - 180);
              if (Math.hypot(gx - player.x, gy - player.y) < 130) {
                gx = player.x < W * 0.5 ? W * 0.75 : W * 0.25;
              }
              hazards.push({
                id: nextId++,
                kind: 'ghost',
                x: gx,
                y: gy,
                vx: (Math.random() - 0.5) * 90 * mod.speedMultiplier,
                vy: (Math.random() - 0.5) * 68 * mod.speedMultiplier,
                radius: 33,
                telegraph: 0.75 + mod.warningExtraSec * 0.5,
              });
              ghostTimer = pCfg.ghostIntervalSec * mod.intervalMultiplier;
            }
          }

          if (pCfg.oilIntervalSec < 100) {
            oilTimer -= dt;
            if (oilTimer <= 0 && hazards.length < pCfg.maxObstacles) {
              const fromLeft = Math.random() < 0.5;
              hazards.push({
                id: nextId++,
                kind: 'slick',
                x: fromLeft ? -35 : W + 35,
                y: 90 + Math.random() * (H - 190),
                vx: (fromLeft ? 1 : -1) * 140 * mod.speedMultiplier,
                vy: (Math.random() - 0.5) * 28,
                radius: 36,
              });
              oilTimer = pCfg.oilIntervalSec * mod.intervalMultiplier;
            }
          }
        }

        // Collision Detection
        let hitboxR = player.bodyRadius * GAME_CONFIG.playerHitboxRatio;
        if (character.skill.id === 'shrink' && player.skillActive > 0) {
          hitboxR *= 0.6;
        }
        const isGliding =
          character.skill.id === 'glide' && player.skillActive > 0;
        const isDiving =
          character.skill.id === 'dive' && player.skillActive > 0;

        for (let i = hazards.length - 1; i >= 0; i--) {
          const h = hazards[i];

          if (h.kind === 'hooks') {
            h.x += h.vx * dt;
            h.y += h.vy * dt;

            const ignoredByDive = isDiving && player.y < H * 0.52;
            if (!ignoredByDive) {
              for (let idx = 0; idx < h.hookXOffsets.length; idx++) {
                const hx = h.x + h.hookXOffsets[idx];
                const hy = h.y + h.hooksYOffsets[idx];
                if (
                  Math.hypot(player.x - hx, player.y - hy) <
                  h.radius + hitboxR
                ) {
                  applyDamage();
                  hazards.splice(i, 1);
                  if (finished) return;
                  break;
                }
              }
            }
            if (i < hazards.length && h.y > H + 70) {
              score += cfg.dodgePoints;
              hazards.splice(i, 1);
            }
          } else if (h.kind === 'trawl') {
            if (h.telegraph > 0) {
              h.telegraph -= dt;
            } else {
              h.x += h.vx * dt;
              const ignoredByGlide = isGliding;
              if (!ignoredByGlide) {
                const closestX = Math.max(
                  h.x,
                  Math.min(player.x, h.x + h.width)
                );
                const closestY = Math.max(
                  h.y,
                  Math.min(player.y, h.y + h.height)
                );
                if (
                  Math.hypot(player.x - closestX, player.y - closestY) < hitboxR
                ) {
                  applyDamage();
                  hazards.splice(i, 1);
                  if (finished) return;
                  continue;
                }
              }
              if (h.x + h.width < -40) {
                score += cfg.dodgePoints * 2;
                hazards.splice(i, 1);
              }
            }
          } else if (h.kind === 'ghost') {
            if (h.telegraph > 0) {
              h.telegraph -= dt;
            } else {
              h.x += h.vx * dt;
              h.y += h.vy * dt;
              if (h.x < 40 || h.x > W - 40) h.vx *= -1;
              if (h.y < 55 || h.y > H - 40) h.vy *= -1;

              const ignoredByGlide = isGliding && player.y > H * 0.45;
              if (
                !ignoredByGlide &&
                !trapped.active &&
                player.invuln <= 0 &&
                Math.hypot(player.x - h.x, player.y - h.y) <
                  h.radius + hitboxR
              ) {
                if (player.skillActive > 0 && player.shieldCharges > 0) {
                  player.shieldCharges = 0;
                  player.skillActive = 0;
                  player.invuln = 0.8;
                  soundEngine.playShieldBlock();
                  spawnParticles(player.x, player.y, '#34D399', 14);
                } else {
                  trapped.active = true;
                  trapped.taps = 0;
                  trapped.timeLeft = cfg.ghostNetEscapeTimeSec;
                  trapped.netId = h.id;
                  soundEngine.playHitDamage();
                  setTrappedUi({
                    active: true,
                    taps: 0,
                    timeLeft: cfg.ghostNetEscapeTimeSec,
                  });
                }
                hazards.splice(i, 1);
                continue;
              }
            }
          } else if (h.kind === 'slick') {
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            if (!isGliding && !(isDiving && player.y < H * 0.52)) {
              if (
                Math.hypot(player.x - h.x, player.y - h.y) <
                h.radius + hitboxR
              ) {
                player.slowTimer = 2.0;
              }
            }
            if (h.x < -80 || h.x > W + 80) {
              hazards.splice(i, 1);
            }
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        if (elapsed - lastHudSync > 0.08) {
          lastHudSync = elapsed;
          setHudTime(Math.max(0, Math.ceil(cfg.durationSec - elapsed)));
          setHudHp(player.hp);
          setHudScore(score);
          setSkillActiveRem(player.skillActive);
          setSkillCooldownRem(player.skillCooldown);
          if (trapped.active) {
            setTrappedUi({
              active: true,
              taps: trapped.taps,
              timeLeft: trapped.timeLeft,
            });
          }
        }

        if (elapsed >= cfg.durationSec) {
          finished = true;
          soundEngine.playStageClear();
          const finalPts = score + player.hp * 40;
          setFinalSummary({
            score: finalPts,
            hp: player.hp,
            giantNetEscaped:
              giantNetsClearedCount > 0 || giantNet.phase === 'CLEARED',
            rescueSuccess: rescue.completed,
          });
          setHudTime(0);
          setHudHp(player.hp);
          setHudScore(finalPts);
          setTrappedUi({
            active: false,
            taps: 0,
            timeLeft: cfg.ghostNetEscapeTimeSec,
          });
          setPhase('DEBRIEF');
          return;
        }
      }
      }

      // Render Canvas
      ctx.save();
      if (shakeTimer > 0) {
        const mag = 7 * (shakeTimer / 0.28);
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07223B');
      bg.addColorStop(0.6, '#051526');
      bg.addColorStop(1, '#030B16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(0, 0, W, 24);

      const sonarActive =
        character.skill.id === 'sonar' && player.skillActive > 0;

      // Rescue Companion Fish Target (using attached blue fish image!)
      if (rescue.active && !rescue.completed) {
        const pulse = 1 + Math.sin(elapsed * 6) * 0.07;
        ctx.save();
        ctx.strokeStyle = '#34D399';
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rescue.x, rescue.y, 46 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw companion fish inside subtle ghost-net lines
        drawCompanionFishSprite(ctx, rescue.x, rescue.y, 26, elapsed, false);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rescue.x - 24, rescue.y - 16);
        ctx.lineTo(rescue.x + 24, rescue.y + 16);
        ctx.moveTo(rescue.x + 24, rescue.y - 16);
        ctx.lineTo(rescue.x - 24, rescue.y + 16);
        ctx.stroke();

        if (rescue.progressSec > 0) {
          const pct = Math.min(1, rescue.progressSec / cfg.rescueHoldSec);
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(
            rescue.x,
            rescue.y,
            52,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * pct
          );
          ctx.stroke();
        }

        ctx.fillStyle = '#A7F3D0';
        ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('受困小魚同伴！靠近停留 2 秒救援', rescue.x, rescue.y - 56);
        ctx.restore();
      } else if (rescue.celebrationTimer > 0) {
        drawCompanionFishSprite(ctx, rescue.x, rescue.y, 26, elapsed, true);
        ctx.fillStyle = '#6EE7B7';
        ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('謝謝你救了我！', rescue.x, rescue.y - 36);
      }

      // Render Regular Hazards
      for (const h of hazards) {
        if (h.kind === 'hooks') {
          if (sonarActive) {
            ctx.save();
            ctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(h.x, h.y);
            ctx.lineTo(h.x + h.vx * 2.2, h.y + h.vy * 2.2);
            ctx.stroke();
            ctx.restore();
          }

          h.hookXOffsets.forEach((ox, idx) => {
            const hx = h.x + ox;
            const hy = h.y + h.hooksYOffsets[idx];
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(hx, 0);
            ctx.lineTo(hx, hy - 8);
            ctx.stroke();

            ctx.strokeStyle = '#F8FAFC';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(hx, hy, 10, 0.1 * Math.PI, 1.25 * Math.PI);
            ctx.stroke();
            ctx.fillStyle = 'rgba(248, 113, 113, 0.25)';
            ctx.beginPath();
            ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (h.kind === 'trawl') {
          if (h.telegraph > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
            ctx.setLineDash([8, 6]);
            ctx.lineWidth = 2.5;
            ctx.fillRect(40, h.y, W - 60, h.height);
            ctx.strokeRect(40, h.y, W - 60, h.height);
            ctx.fillStyle = '#FECACA';
            ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(
              `高速底拖網警告！${h.telegraph.toFixed(1)}s 後橫掃`,
              W * 0.5,
              h.y + h.height * 0.5
            );
            ctx.restore();
          } else {
            ctx.save();
            ctx.fillStyle = 'rgba(245, 158, 11, 0.26)';
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 3;
            ctx.fillRect(h.x, h.y, h.width, h.height);
            ctx.strokeRect(h.x, h.y, h.width, h.height);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
            ctx.lineWidth = 1.5;
            for (let gx = h.x + 15; gx < h.x + h.width; gx += 20) {
              ctx.beginPath();
              ctx.moveTo(gx, h.y);
              ctx.lineTo(gx, h.y + h.height);
              ctx.stroke();
            }
            for (let gy = h.y + 18; gy < h.y + h.height; gy += 22) {
              ctx.beginPath();
              ctx.moveTo(h.x, gy);
              ctx.lineTo(h.x + h.width, gy);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (h.kind === 'ghost') {
          if (h.telegraph > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.8)';
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#E9D5FF';
            ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('幽靈漁網出現', h.x, h.y + 4);
            ctx.restore();
          } else {
            ctx.save();
            ctx.translate(h.x, h.y);
            ctx.fillStyle = 'rgba(139, 92, 246, 0.26)';
            ctx.strokeStyle = '#C084FC';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(221, 214, 254, 0.65)';
            ctx.lineWidth = 1.4;
            for (let k = -18; k <= 18; k += 12) {
              ctx.beginPath();
              ctx.moveTo(k, -20);
              ctx.lineTo(k, 20);
              ctx.moveTo(-20, k);
              ctx.lineTo(20, k);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (h.kind === 'slick') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Giant Fishing Net Warning & Active Rendering
      if (giantNet.phase === 'WARNING') {
        ctx.save();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.fillRect(0, 26, W, giantNet.gapTop - 26);
        ctx.fillRect(
          0,
          giantNet.gapTop + giantNet.gapHeight,
          W,
          H - (giantNet.gapTop + giantNet.gapHeight)
        );

        ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.fillRect(0, giantNet.gapTop, W, giantNet.gapHeight);
        ctx.strokeRect(0, giantNet.gapTop, W, giantNet.gapHeight);

        ctx.fillStyle = '#6EE7B7';
        ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `← 第 ${giantNet.waveIndex} 道巨型漁網安全出口！${giantNet.warningTimer.toFixed(1)}s 後衝擊 →`,
          W * 0.5,
          giantNet.gapTop + giantNet.gapHeight * 0.5 + 6
        );
        ctx.restore();
      } else if (giantNet.phase === 'ACTIVE') {
        ctx.save();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.4)';
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 3;
        ctx.fillRect(giantNet.x, 24, giantNet.width, giantNet.gapTop - 24);
        ctx.strokeRect(giantNet.x, 24, giantNet.width, giantNet.gapTop - 24);

        const botY = giantNet.gapTop + giantNet.gapHeight;
        ctx.fillRect(giantNet.x, botY, giantNet.width, H - botY);
        ctx.strokeRect(giantNet.x, botY, giantNet.width, H - botY);

        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 3;
        ctx.fillRect(
          giantNet.x - 10,
          giantNet.gapTop,
          giantNet.width + 20,
          giantNet.gapHeight
        );
        ctx.strokeRect(
          giantNet.x - 10,
          giantNet.gapTop,
          giantNet.width + 20,
          giantNet.gapHeight
        );

        ctx.fillStyle = '#A7F3D0';
        ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          '安全出口',
          giantNet.x + giantNet.width * 0.5,
          giantNet.gapTop + giantNet.gapHeight * 0.5 + 5
        );
        ctx.restore();
      }

      // Particles
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Player Sprite
      const hurtBlink =
        player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0;
      if (!hurtBlink) {
        const scaleMult =
          character.skill.id === 'shrink' && player.skillActive > 0 ? 0.6 : 1;
        const alpha =
          character.skill.id === 'dive' && player.skillActive > 0 ? 0.65 : 1;
        drawCreatureSprite(
          ctx,
          character.id,
          player.x,
          player.y,
          player.bodyRadius,
          elapsed,
          player.vx,
          player.vy,
          player.invuln > 1.0,
          {
            skillActive: player.skillActive > 0,
            scaleMultiplier: scaleMult,
            alpha,
            ringColor:
              character.skill.id === 'shield' ? '#34D399' : character.accentColor,
          }
        );
      }

      if (trapped.active) {
        ctx.save();
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.bodyRadius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      triggerSkillRef.current = null;
      triggerEscapeTapRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [phase, character, difficultyMode, cfg]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'PLAYING' || isPausedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerTargetRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const debrief = STAGE_EDUCATIONAL_DEBRIEFS.overfishing;

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono tracking-wider text-rose-400">
            STAGE 04 · 難度 ★★★★★ · 高難度終極守護 · {diff.label}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50">
            第四關｜海洋守護者大作戰
          </h1>
        </div>
      </div>

      {phase === 'FAILED' && (
        <FailureRetryPanel
          stageName="第四關｜海洋守護者大作戰"
          failCount={failCount}
          difficultyMode={difficultyMode}
          tipText="操作提示：這關捕撈網速較快！看到底拖網 1.5 秒紅框預警就立刻往上移；被幽靈漁網纏住時在 4 秒內連按 4 次空白鍵脫困；40 秒後留意連續兩道巨型漁網的綠色安全出口！"
          onRetrySameMode={startRound}
          onEnablePartnerMode={() => {
            onEnablePartnerMode();
            setTimeout(() => startRound(), 0);
          }}
        />
      )}

      {(phase === 'READY' || phase === 'PLAYING') && (
        <div className="mt-5 rounded-xl bg-[#0B1D36]/90 border border-cyan-400/25 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-lg bg-[#040B16] border border-slate-800">
            <div className="flex flex-wrap items-center gap-4">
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
                積分：
                <strong className="font-mono text-lg text-amber-300 tabular-nums ml-1">
                  {hudScore}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-3">
              {rescueNotice && (
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <div className="w-6 h-5 shrink-0">
                    <CompanionFishSvg className="w-full h-full" />
                  </div>
                  <span>{rescueNotice}</span>
                </span>
              )}
              {phase === 'PLAYING' && (
                <PauseControlButton isPaused={isPaused} onToggle={togglePause} />
              )}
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

          <div className="relative rounded-xl overflow-hidden border border-cyan-400/30 bg-[#030B16]">
            <canvas
              ref={canvasRef}
              width={GAME_CONFIG.logicalWidth}
              height={GAME_CONFIG.logicalHeight}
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

            {phase === 'READY' && (
              <div className="absolute inset-0 bg-[#040B16]/92 flex flex-col items-center justify-center p-5 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-300">
                  <Anchor className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  高難度最終關：躲避人類捕撈危機 50 秒！
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl text-xs sm:text-sm">
                  <div className="p-3 rounded-lg bg-[#0B1D36] border border-slate-700 flex items-start gap-2.5">
                    <Keyboard className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-white">高速捕撈與雙重巨網</div>
                      <div className="text-slate-300">
                        釣鉤、高速底拖網與幽靈漁網全面加快！被纏住須連按 4 次空白鍵脫困；最後 10 秒將迎來兩道巨型漁網！
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0B1D36] border border-slate-700 flex items-start gap-2.5">
                    <div className="w-9 h-7 shrink-0 mt-0.5">
                      <CompanionFishSvg className="w-full h-full" />
                    </div>
                    <div>
                      <div className="font-bold text-white">支線任務：解救小魚同伴</div>
                      <div className="text-slate-300">
                        22 秒時會出現受困的藍色小魚同伴，靠近停留 2 秒即可完成救援通報（+150 分）！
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
                  <span>開始第四關高難度挑戰</span>
                </button>
              </div>
            )}

            {trappedUi.active && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-md rounded-xl bg-purple-950/95 border-2 border-purple-400 p-4 shadow-2xl text-center space-y-2.5">
                <div className="text-sm font-bold text-purple-100">
                  被幽靈漁網纏住了！快連按 4 次「空白鍵」或下方按鈕脫困（剩{' '}
                  <span className="font-mono text-amber-300 tabular-nums">
                    {trappedUi.timeLeft.toFixed(1)}s
                  </span>
                  ）
                </div>
                <div className="flex items-center justify-center gap-2">
                  {[0, 1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`w-7 h-2.5 rounded-full ${
                        trappedUi.taps > step
                          ? 'bg-emerald-400'
                          : 'bg-purple-800'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => triggerEscapeTapRef.current?.()}
                  disabled={isPaused}
                  className="min-h-[46px] w-full rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-base cursor-pointer active:scale-[0.98]"
                >
                  用力掙脫幽靈漁網！（{trappedUi.taps} / 4）
                </button>
              </div>
            )}

            {phase === 'PLAYING' && isPaused && (
              <PauseOverlay
                stageLabel="第四關｜海洋守護者大作戰"
                onResume={togglePause}
              />
            )}
          </div>

          {phase === 'PLAYING' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SkillActionButton
                character={character}
                skillActiveRemaining={skillActiveRem}
                skillCooldownRemaining={skillCooldownRem}
                disabled={trappedUi.active || isPaused}
                disabledReason={
                  isPaused ? '遊戲暫停中' : '受困脫困中：空白鍵用於掙脫漁網'
                }
                onActivate={() => triggerSkillRef.current?.()}
              />
              <span className="text-xs text-slate-400">
                40～50 秒連續出現兩道巨型漁網 · P 鍵暫停／開始
              </span>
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
                  全關卡突破！{character.name} 成功通過高難度捕撈考驗！
                </h2>
                <p className="text-sm text-slate-300 mt-0.5">
                  本關積分{' '}
                  <strong className="font-mono text-cyan-300 tabular-nums">
                    {finalSummary.score}
                  </strong>{' '}
                  分 · 剩餘愛心 {finalSummary.hp} 顆 ·{' '}
                  {finalSummary.rescueSuccess
                    ? '成功解救藍色小魚同伴'
                    : '完成雙重巨網突圍'}
                </p>
              </div>
            </div>

            {finalSummary.rescueSuccess && (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/50 border border-emerald-400/45 text-xs text-emerald-200">
                <div className="w-8 h-6">
                  <CompanionFishSvg className="w-full h-full" />
                </div>
                <span className="font-bold">小魚同伴已平安獲救！</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-rose-300">{debrief.title}</h3>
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

            <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-400/35 flex items-start gap-3 text-sm text-amber-100 leading-relaxed">
              <PhoneCall className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-amber-200">重要現實安全提醒：</strong>
                遊戲中我們模擬靠近受困小魚同伴進行救援通報；在現實生活海邊若發現受困或擱淺生物，請立刻撥打{' '}
                <strong>118 海巡專線</strong> 交由專業救援團隊處理，切勿自行下水或拉扯漁網，避免受傷！
              </div>
            </div>

            <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-400/30 text-sm text-cyan-100 leading-relaxed">
              <strong className="text-cyan-300">
                「{character.name}」面臨的捕撈衝擊：
              </strong>
              {character.overfishingImpactNote}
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
                  remainingHp: finalSummary.hp,
                  score: finalSummary.score,
                  giantNetEscaped: finalSummary.giantNetEscaped,
                  rescueSuccess: finalSummary.rescueSuccess,
                })
              }
              className="min-h-[50px] px-7 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base flex items-center gap-2 cursor-pointer"
            >
              <span>查看海洋守護成果</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
