import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function generateSpeciesCode(): string {
  const num = Math.floor(100 + Math.random() * 900);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const c1 = letters[Math.floor(Math.random() * letters.length)];
  const c2 = letters[Math.floor(Math.random() * letters.length)];
  return `DSG-26-${c1}${c2}${num}`;
}

function buildOfflineBackupProfile(seed = 0) {
  const presets = [
    {
      name: '星耀深淵鰭',
      sketchObservation:
        '已保留你手繪作品的流線型軀幹、延伸魚鰭與特色輪廓，並轉換為具備生物發光組織的深海生命形態。',
      appearance:
        '全身覆蓋半透明深藍鱗甲，背鰭與尾鰭邊緣分布青綠色發光腺體，能在黑暗海水中釋放柔和冷光進行溝通。',
      habitat: '水深 800 至 1,500 公尺的深海中層微光帶與海底礁脊',
      abilities: [
        {
          title: '生物冷光訊號',
          description: '透過調節體表發光頻率與同伴聯繫，並能短暫干擾掠食者的視覺判斷。',
        },
        {
          title: '微流體壓力感測',
          description: '頭部細長觸鬚可偵測數十公尺外的水流波動，協助在漆黑深海中精準覓食。',
        },
      ],
      diet: '深海浮游甲殼類與有機碎屑（海洋雪）',
      survivalConditions: '適合水溫 4°C – 9°C，偏好水質清澈、溶氧穩定且少塑膠微粒的深層海域',
      threats: '海洋塑膠微粒誤食、海水持續暖化導致適溫帶縮小，以及海底拖網造成的棲地破壞。',
      primaryColorHex: '#22D3EE',
      accentColorHex: '#14B8A6',
    },
    {
      name: '青光珊瑚衛士',
      sketchObservation:
        '依據你手繪的生物造型與配色比例，演繹為擅長穿梭深海珊瑚峽谷與熱泉周邊的守護型物種。',
      appearance:
        '擁有流線且具韌性的防護外殼，雙側翼鰭如透明水母傘膜般柔和擺動，體內可見微弱發光的脈動核心。',
      habitat: '深海冷水珊瑚礁區與火山海脊岩縫',
      abilities: [
        {
          title: '共振護盾光膜',
          description: '遇見強流或威脅時會展開發光薄膜，緩衝水壓衝擊並提醒周邊小型魚群躲避。',
        },
        {
          title: '礁岩共生淨化',
          description: '能過濾水中懸浮微粒並促進周遭冷水珊瑚群落維持健康的水質平衡。',
        },
      ],
      diet: '微型浮游生物、深海矽藻與共生微生物',
      survivalConditions: '適合水溫 5°C – 11°C，需要完整珊瑚礁地形與低污染水域作為繁殖庇護所',
      threats: '海水升溫引發的珊瑚白化、海洋酸化與一次性塑膠垃圾纏繞。',
      primaryColorHex: '#38BDF8',
      accentColorHex: '#2DD4BF',
    },
  ];
  const chosen = presets[seed % presets.length];
  return {
    ...chosen,
    speciesCode: generateSpeciesCode(),
    isOfflineBackup: true,
  };
}

function normalizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/creature/generate', async (req, res) => {
    const body = req.body as {
      imageBase64?: string;
      mimeType?: string;
      regenerateCount?: number;
    };

    const rawBase64 = body?.imageBase64;
    const mimeType = body?.mimeType || 'image/png';
    const regenerateCount = Number(body?.regenerateCount ?? 0);

    if (!rawBase64 || typeof rawBase64 !== 'string') {
      res.status(400).json({ error: '請先上傳或繪製一張海洋生物圖片。' });
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: '僅支援 JPG、PNG 或 WebP 格式的圖片檔案。' });
      return;
    }

    // Strip data URL prefix if present
    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (cleanBase64.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: '圖片檔案過大，請選擇 8MB 以下的圖片。' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      const backupProfile = buildOfflineBackupProfile(regenerateCount);
      res.json({
        creatureProfile: backupProfile,
        generatedImageDataUrl: null,
        imageGenerationFallback: true,
        profileFallback: true,
        notice:
          '目前尚未設定雲端 AI 金鑰，已啟動「深海全息重構引擎」與離線生物圖鑑模式，讓您完整體驗遊戲！',
      });
      return;
    }

    let creatureProfile = buildOfflineBackupProfile(regenerateCount);
    let englishVisualPrompt =
      'A 3D sci-fi bioluminescent deep-sea creature preserving the uploaded drawing silhouette, with glowing cyan fins and delicate tentacles in mysterious deep ocean water.';
    let profileFallback = false;

    // Step 1: Analyze hand-drawn sketch and generate structured Traditional Chinese Codex via gemini-4-hydrogen
    try {
      const analysisPrompt = `你是「AI 深海創世計畫」的首席深海生物學家與科幻生態設計師。
請仔細觀察這張國中生手繪的海洋生物圖片（第 ${regenerateCount + 1} 次分析）：
1. 請務必忠實保留畫作的輪廓、造型比例、顏色與特色（例如翅膀、觸手、大眼睛、尖牙、外殼、發光點或特別花紋）。
2. 請以「繁體中文（台灣國中生易懂、充滿科學探索感）」撰寫專屬虛構生物圖鑑資料。
3. 所有設定必須清楚定位為虛構科幻生物設定。
4. 同時提供一段精確的英文圖像生成提示詞（englishVisualPrompt），描述如何把這張手繪草圖保留原本外型與顏色，轉化為精緻 3D 科幻發光深海生物（完整身體置中，深海背景）。

請嚴格依照 JSON Schema 回傳。`;

      const analysisRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            { text: analysisPrompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: '2到6個字的創意繁體中文深海生物名稱',
              },
              sketchObservation: {
                type: Type.STRING,
                description: '1句話說明從手繪稿中辨識到的造型、輪廓與色彩特徵（繁體中文）',
              },
              appearance: {
                type: Type.STRING,
                description: '生物外觀特徵描述，結合原畫特徵與發光器官或鰭/殼細節，50-85字（繁體中文）',
              },
              habitat: {
                type: Type.STRING,
                description: '適合的深海棲息環境，15-35字（繁體中文）',
              },
              abilities: {
                type: Type.ARRAY,
                description: '恰好兩項特殊能力',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ['title', 'description'],
                },
              },
              diet: {
                type: Type.STRING,
                description: '可能的食物來源，15-30字（繁體中文）',
              },
              survivalConditions: {
                type: Type.STRING,
                description: '說明適合的水溫範圍與棲息條件，25-45字（繁體中文）',
              },
              threats: {
                type: Type.STRING,
                description: '指出可能遭遇的海洋環境問題，25-50字（繁體中文）',
              },
              primaryColorHex: {
                type: Type.STRING,
                description: '代表生物主色調的 Hex 色碼，例如 #22D3EE',
              },
              accentColorHex: {
                type: Type.STRING,
                description: '代表發光細節的 Hex 色碼，例如 #14B8A6',
              },
              englishVisualPrompt: {
                type: Type.STRING,
                description: 'Detailed English prompt to transform this exact sketch into a 3D sci-fi deep sea creature.',
              },
            },
            required: [
              'name',
              'sketchObservation',
              'appearance',
              'habitat',
              'abilities',
              'diet',
              'survivalConditions',
              'threats',
              'primaryColorHex',
              'accentColorHex',
              'englishVisualPrompt',
            ],
          },
        },
      });

      const rawJson = (analysisRes.text ?? '').trim();
      if (rawJson) {
        const parsed = JSON.parse(rawJson) as Record<string, unknown>;
        const rawAbilities = Array.isArray(parsed.abilities) ? parsed.abilities : [];
        const ab1 = (rawAbilities[0] as { title?: string; description?: string }) || {};
        const ab2 = (rawAbilities[1] as { title?: string; description?: string }) || {};

        creatureProfile = {
          name: String(parsed.name || '深海幻光生物').slice(0, 20),
          speciesCode: generateSpeciesCode(),
          sketchObservation: String(
            parsed.sketchObservation || '已保留手繪作品的身體輪廓與色彩特徵。'
          ),
          appearance: String(parsed.appearance || creatureProfile.appearance),
          habitat: String(parsed.habitat || creatureProfile.habitat),
          abilities: [
            {
              title: String(ab1.title || '深海生物發光'),
              description: String(
                ab1.description || '能於無光深海中釋放冷光，進行同伴辨識與防衛。'
              ),
            },
            {
              title: String(ab2.title || '壓差流體感應'),
              description: String(
                ab2.description || '利用體表感官偵測洋流與溫度變化，尋找安全棲地。'
              ),
            },
          ],
          diet: String(parsed.diet || creatureProfile.diet),
          survivalConditions: String(
            parsed.survivalConditions || creatureProfile.survivalConditions
          ),
          threats: String(parsed.threats || creatureProfile.threats),
          primaryColorHex: normalizeHex(parsed.primaryColorHex, '#22D3EE'),
          accentColorHex: normalizeHex(parsed.accentColorHex, '#14B8A6'),
          isOfflineBackup: false,
        };

        if (typeof parsed.englishVisualPrompt === 'string' && parsed.englishVisualPrompt.length > 10) {
          englishVisualPrompt = parsed.englishVisualPrompt;
        }
      }
    } catch (err) {
      console.warn('[gemini-4-hydrogen] Sketch analysis fallback triggered:', err);
      profileFallback = true;
    }

    // Step 2: Attempt AI 3D image generation from user's sketch via gemini-3.1-flash-lite-image
    let generatedImageDataUrl: string | null = null;
    let imageGenerationFallback = false;
    let notice: string | null = null;

    try {
      const variationCue =
        regenerateCount > 0
          ? `Render variation #${regenerateCount + 1}: refine subtle bioluminescent shimmer and volumetric abyssal lighting angle while strictly keeping the original silhouette.`
          : '';

      const imagePrompt = `Transform the attached hand-drawn marine creature sketch into a high-quality 3D sci-fi bioluminescent deep-sea organism.
STRICT REQUIREMENTS:
1. Preserve the exact overall silhouette, body proportions, distinctive limbs/fins/eyes, and main colors from the hand-drawn sketch—do NOT replace it with a completely unrelated creature.
2. Upgrade the surface into realistic 3D translucent skin, subtle armored plates, delicate glowing fins, tentacles, or bioluminescent light organs.
3. Place the complete creature fully visible and centered inside a mysterious deep-ocean abyssal environment with soft blue-teal volumetric light rays and tiny floating particles.
4. No text, no labels, no watermarks.
Visual description based on the sketch: ${englishVisualPrompt}. ${variationCue}`;

      const imageRes = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType,
              },
            },
            {
              text: imagePrompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: '1:1',
          },
        },
      });

      for (const part of imageRes.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const outMime = part.inlineData.mimeType ?? 'image/png';
          generatedImageDataUrl = `data:${outMime};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!generatedImageDataUrl) {
        imageGenerationFallback = true;
        notice =
          'AI 圖像模型未回傳影像，已自動啟動「深海全息 3D 重構引擎」保留你的原畫輪廓並繼續遊戲！';
      }
    } catch (err) {
      console.warn('[gemini-3.1-flash-lite-image] Fallback triggered:', err);
      imageGenerationFallback = true;
      notice = profileFallback
        ? '目前雲端 AI 服務暫時無法使用，已啟動「深海全息重構引擎」與備援圖鑑，讓您順利繼續體驗！'
        : 'AI 視覺分析已完成物種設定！由於目前未啟用雲端圖像生成額度，系統已自動啟用「深海全息 3D 重構引擎」將你的手繪稿立體化，不影響後續遊戲流程。';
    }

    res.json({
      creatureProfile,
      generatedImageDataUrl,
      imageGenerationFallback,
      profileFallback,
      notice,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Deep Sea Genesis server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
