import { useEffect, useState } from 'react';
import { CharacterId } from '../types/game';

export const CHARACTER_IMAGE_PATHS: Record<CharacterId, string> = {
  turtle: '/assets/aistudio/_________-1_0c479175.png',
  shark: '/assets/aistudio/_________-2_17d091f9.png',
  dolphin: '/assets/aistudio/_________-3_6b3907aa.png',
  flyingfish: '/assets/aistudio/_______-4_0890ddcc.png',
  clownfish: '/assets/aistudio/__________9c13d1f5.png',
  whale: '/assets/aistudio/_________-5_3937c49d.png',
};

export const COMPANION_FISH_IMAGE_PATH =
  '/assets/aistudio/____________efd9cff7.png';

type SpriteKey = CharacterId | 'companion_fish';

const SPRITE_PATHS: Record<SpriteKey, string> = {
  ...CHARACTER_IMAGE_PATHS,
  companion_fish: COMPANION_FISH_IMAGE_PATH,
};

const CHARACTER_LABELS: Record<CharacterId, string> = {
  turtle: '綠蠵龜',
  shark: '大白鯊',
  dolphin: '白海豚',
  flyingfish: '飛魚',
  clownfish: '小丑魚',
  whale: '抹香鯨',
};

interface PreparedSprite {
  canvas: HTMLCanvasElement;
  tintedRedCanvas: HTMLCanvasElement;
  dataUrl: string;
  aspectRatio: number;
}

const spriteCache = new Map<SpriteKey, PreparedSprite>();
const spritePromises = new Map<SpriteKey, Promise<PreparedSprite | null>>();

function prepareSprite(key: SpriteKey): Promise<PreparedSprite | null> {
  const existing = spriteCache.get(key);
  if (existing) return Promise.resolve(existing);

  const pending = spritePromises.get(key);
  if (pending) return pending;

  const promise = new Promise<PreparedSprite | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const workCanvas = document.createElement('canvas');
        workCanvas.width = w;
        workCanvas.height = h;
        const ctx = workCanvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const isCornerWhite = (idx: number) =>
          data[idx + 3] > 200 &&
          data[idx] > 232 &&
          data[idx + 1] > 232 &&
          data[idx + 2] > 232;

        const tl = 0;
        const tr = (w - 1) * 4;
        const bl = (h - 1) * w * 4;
        const br = ((h - 1) * w + (w - 1)) * 4;

        if (
          isCornerWhite(tl) ||
          isCornerWhite(tr) ||
          isCornerWhite(bl) ||
          isCornerWhite(br)
        ) {
          const total = w * h;
          const visited = new Uint8Array(total);
          const queue = new Int32Array(total);
          let head = 0;
          let tail = 0;

          const isNearWhite = (pixelIdx: number) => {
            const p = pixelIdx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            return min > 224 && max - min < 26;
          };

          const enqueue = (pixelIdx: number) => {
            if (visited[pixelIdx]) return;
            if (!isNearWhite(pixelIdx)) return;
            visited[pixelIdx] = 1;
            queue[tail++] = pixelIdx;
          };

          for (let x = 0; x < w; x++) {
            enqueue(x);
            enqueue((h - 1) * w + x);
          }
          for (let y = 0; y < h; y++) {
            enqueue(y * w);
            enqueue(y * w + (w - 1));
          }

          while (head < tail) {
            const cur = queue[head++];
            const p = cur * 4;
            data[p + 3] = 0;

            const cx = cur % w;
            const cy = (cur - cx) / w;
            if (cx > 0) enqueue(cur - 1);
            if (cx < w - 1) enqueue(cur + 1);
            if (cy > 0) enqueue(cur - w);
            if (cy < h - 1) enqueue(cur + w);
          }

          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              if (visited[idx]) continue;
              const touchesBg =
                visited[idx - 1] ||
                visited[idx + 1] ||
                visited[idx - w] ||
                visited[idx + w];
              if (touchesBg) {
                const p = idx * 4;
                const lum =
                  0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
                if (lum > 205) {
                  data[p + 3] = Math.min(data[p + 3], 70);
                }
              }
            }
          }

          ctx.putImageData(imgData, 0, 0);
        }

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const a = data[(y * w + x) * 4 + 3];
            if (a > 12) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          minX = 0;
          minY = 0;
          maxX = w - 1;
          maxY = h - 1;
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;

        const cleanCanvas = document.createElement('canvas');
        cleanCanvas.width = cropW;
        cleanCanvas.height = cropH;
        const cCtx = cleanCanvas.getContext('2d');
        if (!cCtx) {
          resolve(null);
          return;
        }
        cCtx.drawImage(
          workCanvas,
          minX,
          minY,
          cropW,
          cropH,
          0,
          0,
          cropW,
          cropH
        );

        const redCanvas = document.createElement('canvas');
        redCanvas.width = cropW;
        redCanvas.height = cropH;
        const rCtx = redCanvas.getContext('2d');
        if (rCtx) {
          rCtx.drawImage(cleanCanvas, 0, 0);
          rCtx.globalCompositeOperation = 'source-atop';
          rCtx.fillStyle = 'rgba(239, 68, 68, 0.65)';
          rCtx.fillRect(0, 0, cropW, cropH);
        }

        const prepared: PreparedSprite = {
          canvas: cleanCanvas,
          tintedRedCanvas: redCanvas,
          dataUrl: cleanCanvas.toDataURL('image/png'),
          aspectRatio: cropW / cropH,
        };
        spriteCache.set(key, prepared);
        resolve(prepared);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = SPRITE_PATHS[key];
  });

  spritePromises.set(key, promise);
  return promise;
}

if (typeof window !== 'undefined') {
  (Object.keys(SPRITE_PATHS) as SpriteKey[]).forEach((key) => {
    void prepareSprite(key);
  });
}

interface CreatureSvgProps {
  id: CharacterId;
  className?: string;
}

export function CreatureSvg({
  id,
  className = 'w-full h-full',
}: CreatureSvgProps) {
  const [srcUrl, setSrcUrl] = useState<string>(
    () => spriteCache.get(id)?.dataUrl || CHARACTER_IMAGE_PATHS[id]
  );

  useEffect(() => {
    const cached = spriteCache.get(id);
    if (cached) {
      setSrcUrl(cached.dataUrl);
      return;
    }
    setSrcUrl(CHARACTER_IMAGE_PATHS[id]);
    let mounted = true;
    void prepareSprite(id).then((prepared) => {
      if (mounted && prepared) {
        setSrcUrl(prepared.dataUrl);
      }
    });
    return () => {
      mounted = false;
    };
  }, [id]);

  return (
    <img
      src={srcUrl}
      alt={CHARACTER_LABELS[id]}
      referrerPolicy="no-referrer"
      className={`${className} object-contain select-none`}
      draggable={false}
    />
  );
}

export function CompanionFishSvg({
  className = 'w-full h-full',
}: {
  className?: string;
}) {
  const [srcUrl, setSrcUrl] = useState<string>(
    () => spriteCache.get('companion_fish')?.dataUrl || COMPANION_FISH_IMAGE_PATH
  );

  useEffect(() => {
    const cached = spriteCache.get('companion_fish');
    if (cached) {
      setSrcUrl(cached.dataUrl);
      return;
    }
    let mounted = true;
    void prepareSprite('companion_fish').then((prepared) => {
      if (mounted && prepared) {
        setSrcUrl(prepared.dataUrl);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <img
      src={srcUrl}
      alt="受困的海洋魚夥伴"
      referrerPolicy="no-referrer"
      className={`${className} object-contain select-none`}
      draggable={false}
    />
  );
}

export interface SpriteDrawOptions {
  skillActive?: boolean;
  scaleMultiplier?: number;
  alpha?: number;
  ringColor?: string;
}

export function drawCreatureSprite(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  x: number,
  y: number,
  radius: number,
  time: number,
  vx: number,
  vy: number,
  hurtFlash: boolean,
  options?: SpriteDrawOptions
) {
  const prepared = spriteCache.get(id);
  if (!prepared) {
    void prepareSprite(id);
  }

  const scaleMult = options?.scaleMultiplier ?? 1;
  const alpha = options?.alpha ?? 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  if (options?.skillActive) {
    const pulse = 1 + Math.sin(time * 10) * 0.06;
    ctx.save();
    ctx.strokeStyle = options.ringColor || '#22D3EE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.25 * scaleMult * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const flipX = vx < -35 ? -1 : 1;
  const tilt = Math.max(-0.28, Math.min(0.28, (vy / 380) * flipX));
  const breathScale = 1 + Math.sin(time * 6.5) * 0.03;

  ctx.scale(
    flipX * breathScale * scaleMult,
    breathScale * (1 / Math.sqrt(breathScale)) * scaleMult
  );
  ctx.rotate(tilt);

  if (hurtFlash) {
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 18;
  } else if (options?.skillActive) {
    ctx.shadowColor = options.ringColor || '#34D399';
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = 'rgba(34, 211, 238, 0.4)';
    ctx.shadowBlur = 12;
  }

  if (prepared) {
    const spriteToDraw = hurtFlash ? prepared.tintedRedCanvas : prepared.canvas;
    const drawHeight = radius * 2.35;
    const drawWidth = drawHeight * prepared.aspectRatio;
    ctx.drawImage(
      spriteToDraw,
      -drawWidth / 2,
      -drawHeight / 2,
      drawWidth,
      drawHeight
    );
  } else {
    ctx.fillStyle = hurtFlash ? '#EF4444' : '#22D3EE';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCompanionFishSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  time: number,
  rescued = false
) {
  const prepared = spriteCache.get('companion_fish');
  if (!prepared) {
    void prepareSprite('companion_fish');
  }

  ctx.save();
  ctx.translate(x, y);

  // Subtle struggle wiggle when trapped, smooth swim when rescued
  const tilt = rescued
    ? Math.sin(time * 5) * 0.08
    : Math.sin(time * 14) * 0.16;
  const bob = Math.sin(time * (rescued ? 4 : 9)) * 3;
  ctx.translate(0, bob);
  ctx.rotate(tilt);

  ctx.shadowColor = rescued ? '#34D399' : '#38BDF8';
  ctx.shadowBlur = 14;

  if (prepared) {
    const drawHeight = radius * 2.15;
    const drawWidth = drawHeight * prepared.aspectRatio;
    ctx.drawImage(
      prepared.canvas,
      -drawWidth / 2,
      -drawHeight / 2,
      drawWidth,
      drawHeight
    );
  } else {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
