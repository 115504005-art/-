import { DecisionQuestion, DifficultyMode } from '../types/game';

export const GAME_CONFIG = {
  logicalWidth: 960,
  logicalHeight: 540,
  playerBaseSpeed: 260,
  playerBodyRadius: 28,
  playerHitboxRatio: 0.8, // 80% of visible body
  invulnerabilitySec: 1.5,
  defaultHearts: 3,

  difficultyModifiers: {
    normal: {
      label: '標準探索模式',
      speedMultiplier: 1.0,
      intervalMultiplier: 1.0,
      warningExtraSec: 0,
      cooldownMultiplier: 1.0,
      allowHeartSupply: true,
      initialHearts: 3,
    },
    partner: {
      label: '海洋夥伴模式',
      speedMultiplier: 0.8,
      intervalMultiplier: 1.25,
      warningExtraSec: 1.0,
      cooldownMultiplier: 0.8,
      allowHeartSupply: true,
      initialHearts: 4,
    },
    advanced: {
      label: '海洋守護者進階挑戰',
      speedMultiplier: 1.2,
      intervalMultiplier: 0.85,
      warningExtraSec: 0,
      cooldownMultiplier: 1.0,
      allowHeartSupply: false,
      initialHearts: 3,
    },
  } satisfies Record<
    DifficultyMode,
    {
      label: string;
      speedMultiplier: number;
      intervalMultiplier: number;
      warningExtraSec: number;
      cooldownMultiplier: number;
      allowHeartSupply: boolean;
      initialHearts: number;
    }
  >,

  stage2Oil: {
    durationSec: 30,
    dodgePoints: 10,
    cleanOrbPoints: 20,
    cleanOrbIntervalSec: 3.4,
    heartSupplyTimeSec: 15,
    phases: [
      {
        startSec: 0,
        endSec: 10,
        name: '初期漏油',
        alertText: '',
        barrelIntervalSec: 2.1,
        barrelSpeed: 120,
        slickIntervalSec: 5.5,
        maxObstacles: 4,
      },
      {
        startSec: 10,
        endSec: 20,
        name: '油污擴散',
        alertText: '危機升級！海面油桶與油污增多，快收集藍色潔淨氣泡！',
        barrelIntervalSec: 1.5,
        barrelSpeed: 155,
        slickIntervalSec: 4.2,
        maxObstacles: 6,
      },
      {
        startSec: 20,
        endSec: 30,
        name: '黑色風暴',
        alertText: '危機升級！最後 10 秒全力閃避油污與油桶！',
        barrelIntervalSec: 1.15,
        barrelSpeed: 190,
        slickIntervalSec: 3.4,
        maxObstacles: 8,
      },
    ],
  },

  stage3Warming: {
    durationSec: 30,
    initialTemp: 26.8,
    minTemp: 24.5,
    warningTemp: 30.0,
    criticalTemp: 32.0,
    resetTempOnDamage: 29.2,
    coolPerTap: 0.34,
    phases: [
      {
        startSec: 0,
        endSec: 10,
        name: '緩慢升溫',
        alertText: '',
        tempRisePerSec: 0.72,
      },
      {
        startSec: 10,
        endSec: 20,
        name: '聖嬰熱浪',
        alertText: '危機升級！熱浪來襲，海水升溫加快，請加快連按空白鍵降溫！',
        tempRisePerSec: 1.15,
      },
      {
        startSec: 20,
        endSec: 30,
        name: '極端高溫',
        alertText: '危機升級！珊瑚白化警戒啟動，全力點擊空白鍵守住 30°C 防線！',
        tempRisePerSec: 1.55,
      },
    ],
  },

  stage4Overfishing: {
    durationSec: 50,
    trawlWarningSec: 1.5,
    giantNetStartSec: 40,
    giantNetWarningSec: 2.2,
    giantNetHeightRatio: 0.68,
    giantNetClearPoints: 200,
    ghostNetEscapeTimeSec: 4.0,
    ghostNetRequiredTaps: 4,
    rescueSpawnSec: 22,
    rescueHoldSec: 2.0,
    rescueBonusPoints: 150,
    dodgePoints: 15,
    phases: [
      {
        startSec: 0,
        endSec: 15,
        name: '密集捕撈',
        alertText: '',
        hookIntervalSec: 2.1,
        trawlIntervalSec: 5.8,
        ghostIntervalSec: 8.5,
        oilIntervalSec: 999,
        obstacleSpeed: 155,
        maxObstacles: 6,
      },
      {
        startSec: 15,
        endSec: 30,
        name: '雙重網羅',
        alertText: '危機升級！幽靈漁網與底拖網速度加快，被纏住需連按 4 次空白鍵脫困！',
        hookIntervalSec: 1.65,
        trawlIntervalSec: 4.5,
        ghostIntervalSec: 5.0,
        oilIntervalSec: 7.5,
        obstacleSpeed: 195,
        maxObstacles: 8,
      },
      {
        startSec: 30,
        endSec: 40,
        name: '全海域圍捕',
        alertText: '危機升級！延繩釣鉤、底拖網與油污同步逼近，注意走位空間！',
        hookIntervalSec: 1.35,
        trawlIntervalSec: 4.2,
        ghostIntervalSec: 4.0,
        oilIntervalSec: 4.8,
        obstacleSpeed: 230,
        maxObstacles: 11,
      },
      {
        startSec: 40,
        endSec: 50,
        name: '最終雙重巨網',
        alertText: '最終危機！兩道巨型漁網連續逼近，看準綠色安全出口連續突圍！',
        hookIntervalSec: 2.6,
        trawlIntervalSec: 999,
        ghostIntervalSec: 999,
        oilIntervalSec: 999,
        obstacleSpeed: 245,
        maxObstacles: 3,
      },
    ],
  },
};

export const STAGE3_DECISION_QUESTIONS: DecisionQuestion[] = [
  {
    id: 'climate-d1',
    question: '下列哪一項行動有助於減緩全球暖化？',
    options: [
      '搭乘大眾運輸工具',
      '增加燃煤發電',
      '長時間開啟不使用的電器',
    ],
    correctIndex: 0,
    explanation:
      '搭乘捷運、公車或鐵路能大幅減少每位乘客的交通碳排放，是最實際的減碳行動；減少溫室氣體需要長期累積，海水不會瞬間降溫，但能避免海洋持續惡化。',
  },
  {
    id: 'climate-d2',
    question: '為了減少溫室氣體排放並保護海洋生態，日常生活中應該怎麼做？',
    options: [
      '冷氣全年開到最低溫 16°C',
      '隨手關閉不使用的電器並支持節能設備',
      '大量購買過度包裝與一次性用品',
    ],
    correctIndex: 1,
    explanation:
      '節約用電能減少發電廠燃燒化石燃料產生的二氧化碳，有助減緩氣候變遷與珊瑚白化風險！',
  },
];

export const SDG_CHECKLIST_ITEMS = [
  { id: 'bottle', text: '自備環保水壺。', sdg: 'SDG 12 責任消費' },
  { id: 'plastic', text: '減少使用塑膠吸管及塑膠袋。', sdg: 'SDG 12 · SDG 14' },
  { id: 'power', text: '隨手關閉不使用的電器。', sdg: 'SDG 13 氣候行動' },
  { id: 'transit', text: '多搭乘大眾運輸工具。', sdg: 'SDG 13 氣候行動' },
  { id: 'litter', text: '不任意丟棄垃圾。', sdg: 'SDG 14 海洋生態' },
  { id: 'wildlife', text: '不購買來源不明的海洋生物製品。', sdg: 'SDG 14 海洋生態' },
  { id: 'cleanup', text: '與家人參加安全的淨灘活動。', sdg: 'SDG 14 海洋生態' },
  { id: 'share', text: '向同學分享海洋保育知識。', sdg: 'SDG 4 · SDG 14' },
];
