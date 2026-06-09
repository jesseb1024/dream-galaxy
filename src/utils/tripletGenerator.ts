import type { Difficulty, DreamPoint, Pole, ValidationRound } from '../types';
import { getPoleForScore, NEAR_ZERO_THRESHOLD, PRINCIPAL_COMPONENTS } from './pcConstants';

interface IndexedDream {
  point: DreamPoint;
  score: number;
}

interface PCIndex {
  positive: IndexedDream[];
  negative: IndexedDream[];
  magnitudes: number[];
  separations: number[];
  spreads: number[];
}

export interface TripletGenerator {
  generate: (
    pcId: number | 'random',
    difficulty: Difficulty
  ) => ValidationRound | null;
}

const SAMPLE_SIZE = 2000;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function randomPick<T>(array: T[]): T | null {
  if (array.length === 0) return null;
  return array[Math.floor(Math.random() * array.length)];
}

function pickDistinct<T>(array: T[], count: number): T[] {
  const shuffled = shuffle(array);
  return shuffled.slice(0, count);
}

function calcTripletMetrics(scores: [number, number, number], oddPosition: 0 | 1 | 2) {
  const tripletSpread = Math.max(...scores) - Math.min(...scores);
  const oddScore = scores[oddPosition];
  const majorityScores = scores.filter((_, i) => i !== oddPosition);
  const oddSeparation = Math.min(
    Math.abs(oddScore - majorityScores[0]),
    Math.abs(oddScore - majorityScores[1])
  );
  return { tripletSpread, oddSeparation };
}

function sampleSeparations(posScores: number[], negScores: number[]): number[] {
  if (posScores.length === 0 || negScores.length === 0) return [];

  const separations: number[] = [];
  const sampleCount = Math.min(SAMPLE_SIZE, posScores.length * negScores.length);

  for (let i = 0; i < sampleCount; i++) {
    const pos = posScores[Math.floor(Math.random() * posScores.length)];
    const neg = negScores[Math.floor(Math.random() * negScores.length)];
    separations.push(Math.abs(pos - neg));
  }

  separations.sort((a, b) => a - b);
  return separations;
}

function sampleSpreads(posScores: number[], negScores: number[]): number[] {
  if (posScores.length < 2 && negScores.length < 2) return [];
  if (posScores.length === 0 || negScores.length === 0) return [];

  const spreads: number[] = [];

  for (let i = 0; i < SAMPLE_SIZE; i++) {
    const majorityOnPositive = Math.random() < 0.5;

    if (majorityOnPositive && posScores.length >= 2) {
      const a = posScores[Math.floor(Math.random() * posScores.length)];
      let b = posScores[Math.floor(Math.random() * posScores.length)];
      if (posScores.length > 1) {
        let attempts = 0;
        while (b === a && attempts < 5) {
          b = posScores[Math.floor(Math.random() * posScores.length)];
          attempts++;
        }
      }
      const odd = negScores[Math.floor(Math.random() * negScores.length)];
      spreads.push(Math.max(a, b, odd) - Math.min(a, b, odd));
    } else if (!majorityOnPositive && negScores.length >= 2) {
      const a = negScores[Math.floor(Math.random() * negScores.length)];
      let b = negScores[Math.floor(Math.random() * negScores.length)];
      if (negScores.length > 1) {
        let attempts = 0;
        while (b === a && attempts < 5) {
          b = negScores[Math.floor(Math.random() * negScores.length)];
          attempts++;
        }
      }
      const odd = posScores[Math.floor(Math.random() * posScores.length)];
      spreads.push(Math.max(a, b, odd) - Math.min(a, b, odd));
    }
  }

  spreads.sort((a, b) => a - b);
  return spreads;
}

function buildPCIndexes(dreamPoints: DreamPoint[]): PCIndex[] {
  const indexes: PCIndex[] = Array.from({ length: 10 }, () => ({
    positive: [],
    negative: [],
    magnitudes: [],
    separations: [],
    spreads: [],
  }));

  for (const point of dreamPoints) {
    if (!point.pcScores || point.pcScores.length < 10) continue;

    for (let pcIdx = 0; pcIdx < 10; pcIdx++) {
      const score = point.pcScores[pcIdx];
      if (Math.abs(score) < NEAR_ZERO_THRESHOLD) continue;

      const entry: IndexedDream = { point, score };
      const pole = getPoleForScore(score);
      if (pole === 'positive') {
        indexes[pcIdx].positive.push(entry);
      } else {
        indexes[pcIdx].negative.push(entry);
      }
      indexes[pcIdx].magnitudes.push(Math.abs(score));
    }
  }

  for (let pcIdx = 0; pcIdx < 10; pcIdx++) {
    const idx = indexes[pcIdx];
    idx.magnitudes.sort((a, b) => a - b);

    const posScores = idx.positive.map((d) => d.score);
    const negScores = idx.negative.map((d) => d.score);

    idx.separations = sampleSeparations(posScores, negScores);
    idx.spreads = sampleSpreads(posScores, negScores);
  }

  return indexes;
}

interface DifficultyThresholds {
  minMajorityMagnitude: number;
  minOddMagnitude: number;
  minSeparation: number | null;
  maxSpread: number | null;
}

function getThresholds(index: PCIndex, difficulty: Difficulty, relaxed: boolean): DifficultyThresholds {
  const relaxFactor = relaxed ? 0.7 : 1;

  const p40 = percentile(index.magnitudes, 40) * relaxFactor;
  const p65 = percentile(index.magnitudes, 65) * relaxFactor;
  const p40Sep = percentile(index.separations, 40) * relaxFactor;
  const p70Sep = percentile(index.separations, 70) * relaxFactor;
  const p25Spread = percentile(index.spreads, 25) / relaxFactor;

  switch (difficulty) {
    case 'easy':
      return {
        minMajorityMagnitude: Math.max(p65, 0.1),
        minOddMagnitude: Math.max(p65, 0.1),
        minSeparation: Math.max(p70Sep, 0.5),
        maxSpread: null,
      };
    case 'medium':
      return {
        minMajorityMagnitude: Math.max(p40, 0.1),
        minOddMagnitude: Math.max(p40, 0.1),
        minSeparation: Math.max(p40Sep, 0.2),
        maxSpread: null,
      };
    case 'hard':
      return {
        minMajorityMagnitude: 0.1,
        minOddMagnitude: 0.1,
        minSeparation: null,
        maxSpread: Math.max(p25Spread, 0.3),
      };
  }
}

function filterPool(pool: IndexedDream[], minMagnitude: number): IndexedDream[] {
  return pool.filter((d) => Math.abs(d.score) >= minMagnitude);
}

function tryGenerateRound(
  pcId: number,
  difficulty: Difficulty,
  index: PCIndex,
  relaxed: boolean
): ValidationRound | null {
  const thresholds = getThresholds(index, difficulty, relaxed);
  const majorityPole: Pole = Math.random() < 0.5 ? 'positive' : 'negative';
  const oddPole: Pole = majorityPole === 'positive' ? 'negative' : 'positive';

  const majorityPool = filterPool(
    majorityPole === 'positive' ? index.positive : index.negative,
    thresholds.minMajorityMagnitude
  );
  const oddPool = filterPool(
    oddPole === 'positive' ? index.positive : index.negative,
    thresholds.minOddMagnitude
  );

  if (majorityPool.length < 2 || oddPool.length < 1) return null;

  const maxAttempts = 200;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const majority = pickDistinct(majorityPool, 2);
    if (majority.length < 2) continue;

    const odd = randomPick(oddPool);
    if (!odd) continue;

    const rawDreams = [majority[0], majority[1], odd];
    const rawScores: [number, number, number] = [
      majority[0].score,
      majority[1].score,
      odd.score,
    ];

    const oddPosition = 2 as 0 | 1 | 2;
    const { tripletSpread, oddSeparation } = calcTripletMetrics(rawScores, oddPosition);

    if (thresholds.minSeparation !== null && oddSeparation < thresholds.minSeparation) continue;
    if (thresholds.maxSpread !== null && tripletSpread > thresholds.maxSpread) continue;

    const shuffled = shuffle(
      rawDreams.map((d, i) => ({ dream: d.point, score: d.score, isOdd: i === 2 }))
    );
    const dreams: [DreamPoint, DreamPoint, DreamPoint] = [
      shuffled[0].dream,
      shuffled[1].dream,
      shuffled[2].dream,
    ];
    const scores: [number, number, number] = [
      shuffled[0].score,
      shuffled[1].score,
      shuffled[2].score,
    ];
    const finalOddPosition = shuffled.findIndex((s) => s.isOdd) as 0 | 1 | 2;
    const metrics = calcTripletMetrics(scores, finalOddPosition);

    const pc = PRINCIPAL_COMPONENTS.find((p) => p.id === pcId);
    if (!pc) return null;

    return {
      pcId,
      pcLabel: pc.label,
      difficulty,
      dreams,
      scores,
      majorityPole,
      oddPosition: finalOddPosition,
      tripletSpread: metrics.tripletSpread,
      oddSeparation: metrics.oddSeparation,
      relaxed,
    };
  }

  return null;
}

let cachedIndexes: PCIndex[] | null = null;
let cachedDreamCount = 0;

function getIndexes(dreamPoints: DreamPoint[]): PCIndex[] {
  if (cachedIndexes && cachedDreamCount === dreamPoints.length) {
    return cachedIndexes;
  }
  cachedIndexes = buildPCIndexes(dreamPoints);
  cachedDreamCount = dreamPoints.length;
  return cachedIndexes;
}

export function createTripletGenerator(dreamPoints: DreamPoint[]): TripletGenerator {
  const indexes = getIndexes(dreamPoints);

  return {
    generate(pcIdOrRandom: number | 'random', difficulty: Difficulty): ValidationRound | null {
      const pcId =
        pcIdOrRandom === 'random'
          ? Math.floor(Math.random() * 10) + 1
          : pcIdOrRandom;

      const index = indexes[pcId - 1];
      if (!index || (index.positive.length < 2 && index.negative.length < 2)) return null;

      let round = tryGenerateRound(pcId, difficulty, index, false);
      if (!round) {
        round = tryGenerateRound(pcId, difficulty, index, true);
        if (round) round.relaxed = true;
      }
      return round;
    },
  };
}
