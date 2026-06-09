import { motion } from 'framer-motion';
import type { MinimalPair } from '../types';
import '../styles/MinimalPairViewer.css';

interface MinimalPairViewerProps {
  activeAxis: number;
  principalComponents: Array<{ id: number; label: string; minimalPairs?: MinimalPair[] }>;
}

export function MinimalPairViewer({ activeAxis, principalComponents }: MinimalPairViewerProps) {
  const activePC = principalComponents.find((pc) => pc.id === activeAxis);
  const minimalPairs = activePC?.minimalPairs || [];

  // Generate mock minimal pairs if none exist
  const displayPairs = minimalPairs.length > 0
    ? minimalPairs
    : generateMockPairs(activeAxis);

  return (
    <motion.div
      className="minimal-pair-viewer"
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2 }}
    >
      <h3 className="viewer-title">
        Minimal Pairs - PC {activeAxis}: {activePC?.label || 'Principal Component'}
      </h3>
      
      <div className="pairs-grid">
        {displayPairs.slice(0, 6).map((pair, index) => (
          <motion.div
            key={index}
            className="pair-card"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="pair-positive">
              <span className="pair-label">+</span>
              <span className="pair-text">{pair.positive}</span>
            </div>
            <div className="pair-divider">vs</div>
            <div className="pair-negative">
              <span className="pair-label">-</span>
              <span className="pair-text">{pair.negative}</span>
            </div>
            <div className="pair-score">Score: {pair.score.toFixed(2)}</div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function generateMockPairs(pcId: number): MinimalPair[] {
  const themes: Record<number, { pos: string[]; neg: string[] }> = {
    1: { pos: ['peace', 'calm', 'serenity'], neg: ['chaos', 'turmoil', 'distress'] },
    2: { pos: ['joy', 'happiness', 'elation'], neg: ['sadness', 'despair', 'grief'] },
    3: { pos: ['anxiety', 'worry', 'fear'], neg: ['security', 'safety', 'confidence'] },
    4: { pos: ['war', 'combat', 'conflict'], neg: ['peace', 'harmony', 'unity'] },
    5: { pos: ['work', 'productivity', 'duty'], neg: ['rest', 'leisure', 'freedom'] },
    6: { pos: ['primal', 'instinct', 'nature'], neg: ['civilized', 'refined', 'sophisticated'] },
    7: { pos: ['light', 'brightness', 'illumination'], neg: ['darkness', 'shadow', 'obscurity'] },
    8: { pos: ['movement', 'journey', 'travel'], neg: ['stillness', 'stasis', 'rest'] },
    9: { pos: ['connection', 'unity', 'bond'], neg: ['isolation', 'separation', 'distance'] },
    10: { pos: ['transformation', 'change', 'evolution'], neg: ['stability', 'permanence', 'constancy'] },
  };

  const theme = themes[pcId] || themes[1];
  const pairs: MinimalPair[] = [];

  for (let i = 0; i < 6; i++) {
    const posIdx = i % theme.pos.length;
    const negIdx = i % theme.neg.length;
    pairs.push({
      positive: theme.pos[posIdx],
      negative: theme.neg[negIdx],
      score: 0.8 - (i * 0.1),
    });
  }

  return pairs;
}

