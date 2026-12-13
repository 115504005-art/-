export type CharacterId =
  | 'turtle'
  | 'shark'
  | 'dolphin'
  | 'flyingfish'
  | 'clownfish'
  | 'whale';

export type GameStage =
  | 'SELECT_CHARACTER'
  | 'STAGE_1_QUIZ'
  | 'STAGE_2_OIL'
  | 'STAGE_3_WARMING'
  | 'STAGE_4_OVERFISHING'
  | 'OUTCOME';

export type DifficultyMode = 'normal' | 'partner' | 'advanced';

export interface CharacterSkill {
  id:
    | 'shield'
    | 'dash'
    | 'sonar'
    | 'glide'
    | 'shrink'
    | 'dive';
  name: string;
  effectText: string;
  durationSec: number;
  cooldownSec: number;
}

export interface QuizQuestion {
  id: string;
  categoryLabel: '基礎知識' | '生態習性' | '環境危機應用';
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  hint: string;
  explanation: string;
  sceneImagePath?: string;
}

export interface MarineCharacter {
  id: CharacterId;
  name: string;
  englishName: string;
  scientificName: string;
  imagePath: string;
  tagline: string;
  habitat: string;
  trait: string;
  primaryColor: string;
  accentColor: string;
  skill: CharacterSkill;
  quiz: [QuizQuestion, QuizQuestion, QuizQuestion];
  oilImpactNote: string;
  oilPreventionNote: string;
  warmingImpactNote: string;
  overfishingImpactNote: string;
}

export interface DecisionQuestion {
  id: string;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface StageResults {
  quizScore: number;
  quizCorrectFirstTry: number;
  quizTotalCount: number;
  oilSurvived: boolean;
  oilRemainingHp: number;
  oilScore: number;
  warmingSurvived: boolean;
  warmingRemainingHp: number;
  warmingPeakTemp: number;
  warmingSafeRatio: number;
  warmingTapCount: number;
  warmingScore: number;
  overfishingSurvived: boolean;
  overfishingRemainingHp: number;
  overfishingScore: number;
  giantNetEscaped: boolean;
  rescueSuccess: boolean;
  usedPartnerMode: boolean;
  playedAdvancedMode: boolean;
}
