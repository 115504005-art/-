import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Play,
  RotateCcw,
  Droplets,
  ShieldCheck,
  Keyboard,
  Target,
} from 'lucide-react';
import { DifficultyMode, MarineCharacter } from '../types/game';
import { GAME_CONFIG } from '../config/gameConfig';
import { STAGE_EDUCATIONAL_DEBRIEFS } from '../data/characters';
import { drawCreatureSprite } from './CreatureArtwork';
import {
  HeartsDisplay,
  SkillActionButton,
  FailureRetryPanel,
  PauseControlButton,
  PauseOverlay,
} from './StageSharedUi';
import { soundEngine } from '../utils/sound';

interface Stage2OilGameProps {
  character: MarineCharacter;
  difficultyMode: DifficultyMode;
  onEnablePartnerMode: () => void;
  onComplete: (result: {
    survived: boolean;
    remainingHp: number;
    score: number;
  }) => void;
}

type Phase = 'READY' | 'PLAYING' | 'FAILED' | 'DEBRIEF';

interface OilHazard {
  id: number;
  kind: 'barrel' | 'slick';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  telegraph: number;
}

interface CleanOrb {
  id: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
}

interface HeartPickup {
  x: number;
  y: number;
  vy: number;
  radius: number;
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

export function Stage2OilGame({
  character,
  difficultyMode,
  onEnablePartnerMode,
  onComplete,
}: Stage2OilGameProps) {
  const cfg = GAME_CONFIG.stage2Oil;
  const diff = GAME_CONFIG.difficultyModifiers[difficultyMode];

  const [phase, setPhase] = useState<Phase>('READY');
  const [failCount, setFailCount] = useState(0);
  const [hudTime, setHudTime] = useState(cfg.durationSec);
  const [hudHp, setHudHp] = useState(diff.initialHearts);
  const [hudScore, setHudScore] = useState(0);
  const [orbsCollected, setOrbsCollected] = useState(0);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [skillActiveRem, setSkillActiveRem] = useState(0);
  const [skillCooldownRem, setSkillCooldownRem] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);
  const triggerSkillRef = useRef<(() => void) | null>(null);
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
    setOrbsCollected(0);
    setPhaseBanner(null);
    setSkillActiveRem(0);
    setSkillCooldownRem(0);
    setPhase('PLAYING');
  }, [cfg.durationSec, difficultyMode]);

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
      y: H * 0.72,
      vx: 0,
      vy: 0,
      bodyRadius: GAME_CONFIG.playerBodyRadius,
      hp: mod.initialHearts,
      invuln: 0,
      skillActive: 0,
      skillCooldown: 0,
      shieldCharges: 0,
    };

    let elapsed = 0;
    let score = 0;
    let collectedCount = 0;
    let nextId = 1;
    let currentPhaseIdx = 0;
    let bannerTimer = 0;
    let barrelTimer = 0.7;
    let slickTimer = 2.4;
    let orbTimer = 1.6;
    let heartSpawned = false;
    let hitstopTimer = 0;
    let shakeTimer = 0;
    let lastHudSync = 0;
    let finished = false;

    const hazards: OilHazard[] = [];
    const cleanOrbs: CleanOrb[] = [];
    const heartPickups: HeartPickup[] = [];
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

    const applyDamage = () => {
      if (player.invuln > 0) return;
      if (player.skillActive > 0 && player.shieldCharges > 0) {
        player.shieldCharges = 0;
        player.skillActive = 0;
        player.invuln = 0.6;
        soundEngine.playShieldBlock();
        spawnParticles(player.x, player.y, '#34D399', 16);
        return;
      }
      player.hp -= 1;
      player.invuln = GAME_CONFIG.invulnerabilitySec;
      hitstopTimer = 0.055;
      shakeTimer = 0.25;
      soundEngine.playHitDamage();
      spawnParticles(player.x, player.y, '#EF4444', 14);

      if (player.hp <= 0) {
        finished = true;
        setHudHp(0);
        setHudScore(score);
        setFailCount((prev) => prev + 1);
        setPhase('FAILED');
      }
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      if (!isPausedRef.current) {
        if (hitstopTimer > 0) {
          hitstopTimer -= dt;
        } else if (!finished) {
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

        // Player Movement (260 px/s logical baseline)
        let moveSpeed = GAME_CONFIG.playerBaseSpeed;
        if (character.skill.id === 'dash' && player.skillActive > 0) {
          moveSpeed *= 1.6;
        }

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
            const stepSpeed = Math.min(moveSpeed * 1.15, dist * 10);
            player.vx = (pdx / dist) * stepSpeed;
            player.vy = (pdy / dist) * stepSpeed;
          } else {
            player.vx = 0;
            player.vy = 0;
          }
        } else {
          player.vx *= 0.82;
          player.vy *= 0.82;
        }

        player.x = Math.max(
          player.bodyRadius + 12,
          Math.min(W - player.bodyRadius - 12, player.x + player.vx * dt)
        );
        player.y = Math.max(
          player.bodyRadius + 34,
          Math.min(H - player.bodyRadius - 14, player.y + player.vy * dt)
        );

        // Spawn Falling Oil Barrels
        barrelTimer -= dt;
        if (barrelTimer <= 0 && hazards.length < pCfg.maxObstacles) {
          let sx = 60 + Math.random() * (W - 120);
          if (Math.abs(sx - player.x) < 90 && player.y < 140) {
            sx = sx < W * 0.5 ? sx + 140 : sx - 140;
          }
          hazards.push({
            id: nextId++,
            kind: 'barrel',
            x: sx,
            y: -28,
            vx: (Math.random() - 0.5) * 32,
            vy: pCfg.barrelSpeed * mod.speedMultiplier,
            radius: 22,
            telegraph: 0.55 + mod.warningExtraSec * 0.45,
          });
          barrelTimer = pCfg.barrelIntervalSec * mod.intervalMultiplier;
        }

        // Spawn Drifting Oil Blobs
        slickTimer -= dt;
        if (slickTimer <= 0 && hazards.length < pCfg.maxObstacles) {
          const fromLeft = Math.random() < 0.5;
          let sy = 90 + Math.random() * (H - 170);
          if (Math.abs(sy - player.y) < 85 && (fromLeft ? player.x < 180 : player.x > W - 180)) {
            sy = player.y > H * 0.5 ? 110 : H - 110;
          }
          hazards.push({
            id: nextId++,
            kind: 'slick',
            x: fromLeft ? -35 : W + 35,
            y: sy,
            vx:
              (fromLeft ? 1 : -1) *
              (110 * mod.speedMultiplier + Math.random() * 30),
            vy: (Math.random() - 0.5) * 26,
            radius: 26 + Math.random() * 6,
            telegraph: 0,
          });
          slickTimer = pCfg.slickIntervalSec * mod.intervalMultiplier;
        }

        // Spawn Clean Ocean Orbs (+20 pts each)
        orbTimer -= dt;
        if (orbTimer <= 0) {
          cleanOrbs.push({
            id: nextId++,
            x: 80 + Math.random() * (W - 160),
            y: -20,
            vy: 82 + Math.random() * 28,
            radius: 17,
          });
          orbTimer = cfg.cleanOrbIntervalSec;
        }

        // Spawn Heart Supply at 15s (unless Advanced Challenge)
        if (!heartSpawned && elapsed >= cfg.heartSupplyTimeSec) {
          heartSpawned = true;
          if (mod.allowHeartSupply) {
            heartPickups.push({
              x: 120 + Math.random() * (W - 240),
              y: -20,
              vy: 85,
              radius: 18,
            });
          }
        }

        // Update Clean Orbs
        for (let i = cleanOrbs.length - 1; i >= 0; i--) {
          const orb = cleanOrbs[i];
          orb.y += orb.vy * dt;
          if (
            Math.hypot(player.x - orb.x, player.y - orb.y) <
            player.bodyRadius + orb.radius
          ) {
            score += cfg.cleanOrbPoints;
            collectedCount += 1;
            soundEngine.playCollectOrb();
            spawnParticles(orb.x, orb.y, '#22D3EE', 12);
            cleanOrbs.splice(i, 1);
            continue;
          }
          if (orb.y > H + 30) cleanOrbs.splice(i, 1);
        }

        // Update Heart Supply
        for (let i = heartPickups.length - 1; i >= 0; i--) {
          const hpItem = heartPickups[i];
          hpItem.y += hpItem.vy * dt;
          if (
            Math.hypot(player.x - hpItem.x, player.y - hpItem.y) <
            player.bodyRadius + hpItem.radius
          ) {
            if (player.hp < mod.initialHearts) {
              player.hp += 1;
            } else {
              score += 30;
            }
            soundEngine.playCollectOrb();
            spawnParticles(hpItem.x, hpItem.y, '#FB7185', 12);
            heartPickups.splice(i, 1);
            continue;
          }
          if (hpItem.y > H + 30) heartPickups.splice(i, 1);
        }

        let hitboxR = player.bodyRadius * GAME_CONFIG.playerHitboxRatio;
        if (character.skill.id === 'shrink' && player.skillActive > 0) {
          hitboxR *= 0.6;
        }
        const isGliding =
          character.skill.id === 'glide' && player.skillActive > 0;
        const isDiving =
          character.skill.id === 'dive' && player.skillActive > 0;

        // Direct Arcade Dodge Collisions
        for (let i = hazards.length - 1; i >= 0; i--) {
          const ob = hazards[i];
          if (ob.telegraph > 0) {
            ob.telegraph -= dt;
          } else {
            ob.x += ob.vx * dt;
            ob.y += ob.vy * dt;
          }

          if (ob.telegraph <= 0) {
            const dist = Math.hypot(ob.x - player.x, ob.y - player.y);
            if (dist < ob.radius + hitboxR) {
              const avoided =
                (ob.kind === 'barrel' && isDiving && player.y < H * 0.55) ||
                (ob.kind === 'slick' &&
                  (isGliding || (isDiving && player.y > H * 0.45)));
              if (!avoided) {
                applyDamage();
                hazards.splice(i, 1);
                if (finished) return;
                continue;
              }
            }
          }

          if (ob.y > H + 70 || ob.x < -90 || ob.x > W + 90) {
            score += cfg.dodgePoints;
            hazards.splice(i, 1);
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        if (elapsed - lastHudSync > 0.1) {
          lastHudSync = elapsed;
          setHudTime(Math.max(0, Math.ceil(cfg.durationSec - elapsed)));
          setHudHp(player.hp);
          setHudScore(score);
          setOrbsCollected(collectedCount);
          setSkillActiveRem(player.skillActive);
          setSkillCooldownRem(player.skillCooldown);
        }

        if (elapsed >= cfg.durationSec) {
          finished = true;
          soundEngine.playStageClear();
          const finalPts = score + player.hp * 30;
          setHudTime(0);
          setHudHp(player.hp);
          setHudScore(finalPts);
          setOrbsCollected(collectedCount);
          setPhase('DEBRIEF');
          return;
        }
      }
      }

      // Render Frame
      ctx.save();
      if (shakeTimer > 0) {
        const mag = 6 * (shakeTimer / 0.25);
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07223B');
      bg.addColorStop(0.55, '#051629');
      bg.addColorStop(1, '#030B16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle underwater light rays
      ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
      for (let r = 0; r < 5; r++) {
        const rx = 100 + r * 195;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 60, 0);
        ctx.lineTo(rx + 125, H);
        ctx.lineTo(rx - 30, H);
        ctx.closePath();
        ctx.fill();
      }

      // Clean Orbs
      for (const orb of cleanOrbs) {
        const pulse = 1 + Math.sin(elapsed * 6 + orb.id) * 0.08;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ECFEFF';
        ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+20', orb.x, orb.y);
      }

      // Heart Pickup
      for (const hpItem of heartPickups) {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
        ctx.beginPath();
        ctx.arc(hpItem.x, hpItem.y, hpItem.radius + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FB7185';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♥', hpItem.x, hpItem.y);
      }

      const sonarActive =
        character.skill.id === 'sonar' && player.skillActive > 0;

      // Oil Hazards
      for (const ob of hazards) {
        if (sonarActive && ob.telegraph <= 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ob.x, ob.y);
          ctx.lineTo(ob.x + ob.vx * 2.2, ob.y + ob.vy * 2.2);
          ctx.stroke();
          ctx.restore();
        }

        if (ob.telegraph > 0) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ob.x, 12);
          ctx.lineTo(ob.x, H);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#FBBF24';
          ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('油桶警告!', ob.x, 36);
        } else if (ob.kind === 'barrel') {
          ctx.save();
          ctx.translate(ob.x, ob.y);
          ctx.fillStyle = '#1E293B';
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-15, -20, 30, 40, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(-15, -4, 30, 8);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(ob.x, ob.y);
          ctx.fillStyle = 'rgba(9, 13, 22, 0.94)';
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, ob.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
          ctx.beginPath();
          ctx.arc(
            -ob.radius * 0.25,
            -ob.radius * 0.2,
            ob.radius * 0.38,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.restore();
        }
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

      ctx.restore();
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

  const debrief = STAGE_EDUCATIONAL_DEBRIEFS.oil;

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono tracking-wider text-cyan-400">
            STAGE 02 · 難度 ★★☆☆☆ · 經典閃避挑戰 · {diff.label}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50">
            第二關｜躲避石油危機
          </h1>
        </div>
      </div>

      {phase === 'FAILED' && (
        <FailureRetryPanel
          stageName="第二關｜躲避石油危機"
          failCount={failCount}
          difficultyMode={difficultyMode}
          tipText="操作提示：注意上方黃色「油桶警告」虛線提早左右閃開，並主動吃藍色「+20 潔淨氣泡」加分，危機時善用空白鍵技能！"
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
              <span className="text-xs font-mono text-cyan-300">
                潔淨氣泡：{orbsCollected} 顆
              </span>
              {phase === 'PLAYING' && (
                <PauseControlButton isPaused={isPaused} onToggle={togglePause} />
              )}
            </div>
          </div>

          {phaseBanner && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg bg-amber-950/70 border border-amber-400/50 text-amber-200 text-sm font-bold text-center"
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
              <div className="absolute inset-0 bg-[#040B16]/88 flex flex-col items-center justify-center p-5 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                  <Droplets className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  任務目標：躲避漏油油桶與油污 30 秒
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl text-xs sm:text-sm">
                  <div className="p-3 rounded-lg bg-[#0B1D36] border border-slate-700 flex items-start gap-2.5">
                    <Keyboard className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-white">移動與技能</div>
                      <div className="text-slate-300">
                        方向鍵 / WASD / 觸控滑動躲避；按空白鍵啟動「{character.skill.name}」
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0B1D36] border border-slate-700 flex items-start gap-2.5">
                    <Target className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-white">閃避與收集</div>
                      <div className="text-slate-300">
                        撞到油桶或黑油污會扣 1 顆愛心；收集藍色「+20 潔淨氣泡」拿高分！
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
                  <span>開始第二關挑戰</span>
                </button>
              </div>
            )}

            {phase === 'PLAYING' && isPaused && (
              <PauseOverlay
                stageLabel="第二關｜躲避石油危機"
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
                disabled={isPaused}
                disabledReason="遊戲暫停中"
                onActivate={() => triggerSkillRef.current?.()}
              />
              <span className="text-xs text-slate-400">
                電腦：方向鍵 / WASD + 空白鍵 · P 鍵暫停／開始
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
                  過關成功！{character.name} 成功躲過 30 秒石油危機！
                </h2>
                <p className="text-sm text-slate-300 mt-0.5">
                  本關積分{' '}
                  <strong className="font-mono text-cyan-300 tabular-nums">
                    {hudScore}
                  </strong>{' '}
                  分 · 收集潔淨氣泡 {orbsCollected} 顆 · 剩餘愛心 {hudHp} 顆
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-amber-300">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-400/30 text-sm text-cyan-100 leading-relaxed">
                <strong className="text-cyan-300">
                  「{character.name}」受到石油污染的影響：
                </strong>
                {character.oilImpactNote}
              </div>
              <div className="p-4 rounded-xl bg-emerald-950/35 border border-emerald-400/30 text-sm text-emerald-100 leading-relaxed">
                <strong className="text-emerald-300">
                  如何預防海洋石油污染：
                </strong>
                {character.oilPreventionNote}
              </div>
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
                  remainingHp: hudHp,
                  score: hudScore,
                })
              }
              className="min-h-[50px] px-7 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base flex items-center gap-2 cursor-pointer"
            >
              <span>前往第三關：控制水溫挑戰</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
