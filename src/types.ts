export interface Dream {
  id: number;
  text: string;
  cluster?: number;
}

export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

export interface DreamPoint extends Dream {
  coordinates: Coordinates;
  cluster: number;
  pcScores?: number[]; // Array of 10 PC scores
}

export interface PrincipalComponent {
  id: number;
  label: string;
}

export interface MinimalPair {
  positive: string;
  negative: string;
  score: number;
}

export interface PCAInterpretation {
  pc: number;
  label: string;
  minimalPairs: MinimalPair[];
}

export type Pole = 'positive' | 'negative';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type AppView = 'galaxy' | 'validation';

export interface ValidationRound {
  pcId: number;
  pcLabel: string;
  difficulty: Difficulty;
  dreams: [DreamPoint, DreamPoint, DreamPoint];
  scores: [number, number, number];
  majorityPole: Pole;
  oddPosition: 0 | 1 | 2;
  tripletSpread: number;
  oddSeparation: number;
  relaxed?: boolean;
}

export interface ValidationRoundResult {
  id: string;
  sessionId: string;
  timestamp: string;
  pcId: number;
  pcLabel: string;
  difficulty: Difficulty;
  dreamIds: [number, number, number];
  scores: [number, number, number];
  majorityPole: Pole;
  oddPosition: 0 | 1 | 2;
  userChoice: 0 | 1 | 2;
  correct: boolean;
  responseTimeMs: number;
  tripletSpread: number;
  oddSeparation: number;
}

export interface ValidationSessionStats {
  totalRounds: number;
  correctRounds: number;
  accuracy: number;
  meanResponseTimeMs: number;
  byPc: Record<number, { total: number; correct: number; accuracy: number }>;
  byDifficulty: Record<Difficulty, { total: number; correct: number; accuracy: number }>;
}

