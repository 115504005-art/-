import { useCallback, useState } from 'react';
import {
  DifficultyMode,
  GameStage,
  MarineCharacter,
  StageResults,
} from './types/game';
import { GAME_CONFIG } from './config/gameConfig';
import { soundEngine } from './utils/sound';
import { OceanBackdrop } from './components/OceanBackdrop';
import { GameHud } from './components/GameHud';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { Stage1Quiz } from './components/Stage1Quiz';
import { Stage2OilGame } from './components/Stage2OilGame';
import { Stage3WarmingGame } from './components/Stage3WarmingGame';
import { Stage4HumanGame } from './components/Stage4HumanGame';
import { OutcomeScreen } from './components/OutcomeScreen';

const createInitialResults = (mode: DifficultyMode): StageResults => ({
  quizScore: 0,
  quizCorrectFirstTry: 0,
  quizTotalCount: 3,
  oilSurvived: false,
  oilRemainingHp: 0,
  oilScore: 0,
  warmingSurvived: false,
  warmingRemainingHp: 0,
  warmingPeakTemp: 26.8,
  warmingSafeRatio: 0,
  warmingTapCount: 0,
  warmingScore: 0,
  overfishingSurvived: false,
  overfishingRemainingHp: 0,
  overfishingScore: 0,
  giantNetEscaped: false,
  rescueSuccess: false,
  usedPartnerMode: mode === 'partner',
  playedAdvancedMode: false,
});

export default function App() {
  const [stage, setStage] = useState<GameStage>('SELECT_CHARACTER');
  const [selectedCharacter, setSelectedCharacter] =
    useState<MarineCharacter | null>(null);
  const [difficultyMode, setDifficultyMode] =
    useState<DifficultyMode>('normal');
  const [results, setResults] = useState<StageResults>(() =>
    createInitialResults('normal')
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAndStart = useCallback((character: MarineCharacter) => {
    soundEngine.playSonarPing();
    setSelectedCharacter(character);
    setDifficultyMode('normal');
    setResults(createInitialResults('normal'));
    setStage('STAGE_1_QUIZ');
    scrollToTop();
  }, []);

  const handleEnablePartnerMode = useCallback(() => {
    setDifficultyMode('partner');
    setResults((prev) => ({
      ...prev,
      usedPartnerMode: true,
    }));
  }, []);

  const handleRestart = useCallback(() => {
    soundEngine.playBubbleClick();
    setStage('SELECT_CHARACTER');
    setSelectedCharacter(null);
    setDifficultyMode('normal');
    setResults(createInitialResults('normal'));
    scrollToTop();
  }, []);

  const initialHearts =
    GAME_CONFIG.difficultyModifiers[difficultyMode].initialHearts;

  return (
    <div className="relative min-h-screen flex flex-col bg-[#040B16] text-slate-100">
      <OceanBackdrop />

      <GameHud
        stage={stage}
        character={selectedCharacter}
        difficultyMode={difficultyMode}
        onRestart={handleRestart}
      />

      <div className="relative z-10 flex-1">
        {stage === 'SELECT_CHARACTER' && (
          <CharacterSelectScreen onSelectAndStart={handleSelectAndStart} />
        )}

        {stage === 'STAGE_1_QUIZ' && selectedCharacter && (
          <Stage1Quiz
            key={selectedCharacter.id}
            character={selectedCharacter}
            initialHearts={initialHearts}
            onComplete={(quizRes) => {
              soundEngine.playBubbleClick();
              setResults((prev) => ({
                ...prev,
                quizScore: quizRes.quizScore,
                quizCorrectFirstTry: quizRes.correctFirstTry,
                quizTotalCount: selectedCharacter.quiz.length,
              }));
              setStage('STAGE_2_OIL');
              scrollToTop();
            }}
          />
        )}

        {stage === 'STAGE_2_OIL' && selectedCharacter && (
          <Stage2OilGame
            character={selectedCharacter}
            difficultyMode={difficultyMode}
            onEnablePartnerMode={handleEnablePartnerMode}
            onComplete={(oilRes) => {
              soundEngine.playBubbleClick();
              setResults((prev) => ({
                ...prev,
                oilSurvived: oilRes.survived,
                oilRemainingHp: oilRes.remainingHp,
                oilScore: oilRes.score,
              }));
              setStage('STAGE_3_WARMING');
              scrollToTop();
            }}
          />
        )}

        {stage === 'STAGE_3_WARMING' && selectedCharacter && (
          <Stage3WarmingGame
            character={selectedCharacter}
            difficultyMode={difficultyMode}
            onEnablePartnerMode={handleEnablePartnerMode}
            onComplete={(warmRes) => {
              soundEngine.playBubbleClick();
              setResults((prev) => ({
                ...prev,
                warmingSurvived: warmRes.survived,
                warmingRemainingHp: warmRes.remainingHp,
                warmingPeakTemp: warmRes.peakTemp,
                warmingSafeRatio: warmRes.safeRatio,
                warmingTapCount: warmRes.tapCount,
                warmingScore: warmRes.score,
              }));
              setStage('STAGE_4_OVERFISHING');
              scrollToTop();
            }}
          />
        )}

        {stage === 'STAGE_4_OVERFISHING' && selectedCharacter && (
          <Stage4HumanGame
            character={selectedCharacter}
            difficultyMode={difficultyMode}
            onEnablePartnerMode={handleEnablePartnerMode}
            onComplete={(fishRes) => {
              soundEngine.playStageClear();
              setResults((prev) => ({
                ...prev,
                overfishingSurvived: fishRes.survived,
                overfishingRemainingHp: fishRes.remainingHp,
                overfishingScore: fishRes.score,
                giantNetEscaped: fishRes.giantNetEscaped,
                rescueSuccess: fishRes.rescueSuccess,
              }));
              setStage('OUTCOME');
              scrollToTop();
            }}
          />
        )}

        {stage === 'OUTCOME' && selectedCharacter && (
          <OutcomeScreen
            character={selectedCharacter}
            results={results}
            onRestart={handleRestart}
          />
        )}
      </div>
    </div>
  );
}
