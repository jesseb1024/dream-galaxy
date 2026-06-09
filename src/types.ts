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

