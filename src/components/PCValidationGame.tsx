import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Difficulty, DreamPoint, PrincipalComponent, ValidationRound } from '../types';
import { createTripletGenerator } from '../utils/tripletGenerator';
import {
  buildRoundResult,
  clearAllResults,
  computeStats,
  createSessionId,
  downloadFile,
  exportToCSV,
  exportToJSON,
  loadAllResults,
  saveResult,
} from '../utils/validationAnalytics';
import { getPoleForScore, getPoleName, parsePoleLabel } from '../utils/pcConstants';
import '../styles/PCValidationGame.css';

interface PCValidationGameProps {
  dreamPoints: DreamPoint[];
  principalComponents: PrincipalComponent[];
}

const CARD_LABELS = ['A', 'B', 'C'];
const TEXT_TRUNCATE = 300;

export function PCValidationGame({ dreamPoints, principalComponents }: PCValidationGameProps) {
  const [sessionId] = useState(createSessionId);
  const [selectedPc, setSelectedPc] = useState<number | 'random'>('random');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [round, setRound] = useState<ValidationRound | null>(null);
  const [userChoice, setUserChoice] = useState<0 | 1 | 2 | null>(null);
  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set());
  const [sessionResults, setSessionResults] = useState(() => loadAllResults());
  const [generateError, setGenerateError] = useState<string | null>(null);
  const roundStartRef = useRef<number>(Date.now());

  const [isInitializing, setIsInitializing] = useState(true);
  const generatorRef = useRef<ReturnType<typeof createTripletGenerator> | null>(null);
  const dreamCount = dreamPoints.length;

  useEffect(() => {
    setIsInitializing(true);
    const timer = setTimeout(() => {
      generatorRef.current = createTripletGenerator(dreamPoints);
      setIsInitializing(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [dreamCount]);

  const sessionStats = useMemo(
    () => computeStats(loadAllResults(), sessionId),
    [sessionResults, sessionId]
  );

  const allStats = useMemo(() => computeStats(loadAllResults()), [sessionResults]);

  const startNewRound = useCallback(() => {
    const generator = generatorRef.current;
    if (!generator) return;

    setUserChoice(null);
    setExpandedCards(new Set());
    setGenerateError(null);

    const newRound = generator.generate(selectedPc, difficulty);
    if (!newRound) {
      setGenerateError('Could not generate a valid triplet. Try a different PC or difficulty.');
      setRound(null);
      return;
    }

    setRound(newRound);
    roundStartRef.current = Date.now();
  }, [selectedPc, difficulty]);

  useEffect(() => {
    if (!isInitializing && generatorRef.current) {
      startNewRound();
    }
  }, [isInitializing, selectedPc, difficulty, startNewRound]);

  const handleChoice = (index: 0 | 1 | 2) => {
    if (!round || userChoice !== null) return;

    const responseTimeMs = Date.now() - roundStartRef.current;
    setUserChoice(index);

    const result = buildRoundResult({
      sessionId,
      pcId: round.pcId,
      pcLabel: round.pcLabel,
      difficulty: round.difficulty,
      dreamIds: round.dreams.map((d) => d.id) as [number, number, number],
      scores: round.scores,
      majorityPole: round.majorityPole,
      oddPosition: round.oddPosition,
      userChoice: index,
      responseTimeMs,
      tripletSpread: round.tripletSpread,
      oddSeparation: round.oddSeparation,
    });

    saveResult(result);
    setSessionResults((prev) => [...prev, result]);
  };

  const toggleExpand = (index: number) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleExportCSV = () => {
    const data = loadAllResults();
    downloadFile(exportToCSV(data), `pc-validation-${Date.now()}.csv`, 'text/csv');
  };

  const handleExportJSON = () => {
    const data = loadAllResults();
    downloadFile(exportToJSON(data), `pc-validation-${Date.now()}.json`, 'application/json');
  };

  const handleClearData = () => {
    if (window.confirm('Clear all validation results? This cannot be undone.')) {
      clearAllResults();
      setSessionResults([]);
    }
  };

  const pc = round
    ? principalComponents.find((p) => p.id === round.pcId)
    : null;
  const poles = pc ? parsePoleLabel(pc.label) : null;
  const majorityName = pc && round ? getPoleName(pc, round.majorityPole) : '';
  const oddPole = round?.majorityPole === 'positive' ? 'negative' : 'positive';
  const oddName = pc && round ? getPoleName(pc, oddPole) : '';

  const isCorrect = userChoice !== null && round && userChoice === round.oddPosition;

  if (isInitializing) {
    return (
      <div className="validation-game validation-loading">
        <div className="validation-loading-spinner" />
        <p>Preparing validation game...</p>
      </div>
    );
  }

  return (
    <div className="validation-game">
      <div className="validation-toolbar">
        <div className="validation-toolbar-left">
          <span className="validation-session-info">
            Session: {sessionStats.totalRounds} rounds ·{' '}
            {(sessionStats.accuracy * 100).toFixed(0)}% accuracy
          </span>
        </div>
        <div className="validation-toolbar-controls">
          <label className="validation-control">
            PC
            <select
              className="cyber-select"
              value={selectedPc}
              onChange={(e) =>
                setSelectedPc(
                  e.target.value === 'random' ? 'random' : parseInt(e.target.value)
                )
              }
              disabled={userChoice === null && round !== null}
            >
              <option value="random">Random</option>
              {principalComponents.map((pc) => (
                <option key={pc.id} value={pc.id}>
                  PC {pc.id}: {pc.label}
                </option>
              ))}
            </select>
          </label>
          <label className="validation-control">
            Difficulty
            <select
              className="cyber-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              disabled={userChoice === null && round !== null}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
          <button className="cyber-button secondary" onClick={handleExportCSV}>
            Export CSV
          </button>
          <button className="cyber-button secondary" onClick={handleExportJSON}>
            Export JSON
          </button>
          <button className="cyber-button secondary" onClick={handleClearData}>
            Clear Data
          </button>
        </div>
      </div>

      <div className="validation-convention-note">
        Pole convention: positive score (≥ 0) = first pole in label; negative = second pole.
        PCA sign is arbitrary — interpret results accordingly.
      </div>

      {generateError && (
        <div className="validation-error">
          {generateError}
          <button className="cyber-button primary" onClick={startNewRound}>
            Retry
          </button>
        </div>
      )}

      {round && pc && poles && (
        <div className="validation-round">
          <div className="validation-prompt">
            <h2 className="validation-dimension">PC {round.pcId}: {round.pcLabel}</h2>
            <p className="validation-instruction">
              Two dreams lean <strong>{majorityName}</strong> · one leans{' '}
              <strong>{oddName}</strong> — find the odd one out.
            </p>
            {round.relaxed && (
              <p className="validation-relaxed-warning">
                Thresholds were relaxed to find a valid triplet for this PC/difficulty.
              </p>
            )}
          </div>

          <div className="validation-cards">
            {round.dreams.map((dream, index) => {
              const isSelected = userChoice === index;
              const isOdd = round.oddPosition === index;
              const showReveal = userChoice !== null;
              const score = round.scores[index];
              const dreamPole = getPoleForScore(score);
              const dreamPoleName = getPoleName(pc, dreamPole);
              const isExpanded = expandedCards.has(index);
              const displayText =
                isExpanded || dream.text.length <= TEXT_TRUNCATE
                  ? dream.text
                  : dream.text.slice(0, TEXT_TRUNCATE) + '…';

              let cardClass = 'validation-card';
              if (showReveal) {
                if (isOdd) cardClass += ' odd-reveal';
                if (isSelected && isCorrect) cardClass += ' correct';
                if (isSelected && !isCorrect) cardClass += ' incorrect';
              } else if (isSelected) {
                cardClass += ' selected';
              }

              return (
                <motion.button
                  key={`${round.pcId}-${dream.id}-${index}`}
                  className={cardClass}
                  onClick={() => handleChoice(index as 0 | 1 | 2)}
                  disabled={userChoice !== null}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="validation-card-header">
                    <span className="validation-card-label">Dream {CARD_LABELS[index]}</span>
                    <span className="validation-card-id">#{dream.id}</span>
                  </div>
                  <p className="validation-card-text">{displayText}</p>
                  {dream.text.length > TEXT_TRUNCATE && (
                    <span
                      className="validation-expand-toggle"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(index);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          toggleExpand(index);
                        }
                      }}
                    >
                      {isExpanded ? 'Show less' : 'Show more'}
                    </span>
                  )}
                  {showReveal && (
                    <div className="validation-card-reveal">
                      <span className="validation-pole-tag">{dreamPoleName}</span>
                      <span className="validation-score">score: {score.toFixed(3)}</span>
                      {isOdd && <span className="validation-odd-badge">ODD ONE OUT</span>}
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {userChoice !== null && (
              <motion.div
                className={`validation-feedback ${isCorrect ? 'correct' : 'incorrect'}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {isCorrect ? '✓ Correct!' : '✗ Incorrect'}
                {!isCorrect && (
                  <span>
                    {' '}
                    — Dream {CARD_LABELS[round.oddPosition]} was the odd one out.
                  </span>
                )}
                <span className="validation-feedback-meta">
                  Spread: {round.tripletSpread.toFixed(3)} · Separation:{' '}
                  {round.oddSeparation.toFixed(3)}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {userChoice !== null && (
            <button className="cyber-button primary validation-next-btn" onClick={startNewRound}>
              Next Round
            </button>
          )}
        </div>
      )}

      <div className="validation-stats-panel">
        <h3>Session Stats</h3>
        <div className="validation-stats-grid">
          <div className="validation-stat-item">
            <span className="validation-stat-label">Rounds</span>
            <span className="validation-stat-value">{sessionStats.totalRounds}</span>
          </div>
          <div className="validation-stat-item">
            <span className="validation-stat-label">Accuracy</span>
            <span className="validation-stat-value">
              {(sessionStats.accuracy * 100).toFixed(1)}%
            </span>
          </div>
          <div className="validation-stat-item">
            <span className="validation-stat-label">Avg Time</span>
            <span className="validation-stat-value">
              {(sessionStats.meanResponseTimeMs / 1000).toFixed(1)}s
            </span>
          </div>
        </div>

        {Object.keys(sessionStats.byPc).length > 0 && (
          <div className="validation-pc-breakdown">
            <h4>By PC (this session)</h4>
            {Object.entries(sessionStats.byPc)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([pcId, stats]) => {
                const pcLabel = principalComponents.find((p) => p.id === Number(pcId))?.label;
                return (
                  <div key={pcId} className="validation-pc-bar-row">
                    <span className="validation-pc-bar-label">
                      PC {pcId}: {pcLabel}
                    </span>
                    <div className="validation-pc-bar-track">
                      <div
                        className="validation-pc-bar-fill"
                        style={{ width: `${stats.accuracy * 100}%` }}
                      />
                    </div>
                    <span className="validation-pc-bar-value">
                      {stats.correct}/{stats.total}
                    </span>
                  </div>
                );
              })}
          </div>
        )}

        <div className="validation-difficulty-breakdown">
          <h4>By Difficulty (all time)</h4>
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => {
            const stats = allStats.byDifficulty[diff];
            return (
              <div key={diff} className="validation-pc-bar-row">
                <span className="validation-pc-bar-label">{diff}</span>
                <div className="validation-pc-bar-track">
                  <div
                    className="validation-pc-bar-fill"
                    style={{ width: `${stats.accuracy * 100}%` }}
                  />
                </div>
                <span className="validation-pc-bar-value">
                  {stats.correct}/{stats.total}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
