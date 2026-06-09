import type { Difficulty, ValidationRoundResult, ValidationSessionStats } from '../types';

const STORAGE_KEY = 'dream-galaxy-validation-results';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createSessionId(): string {
  return crypto.randomUUID();
}

export function loadAllResults(): ValidationRoundResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveResult(result: ValidationRoundResult): void {
  const existing = loadAllResults();
  existing.push(result);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

export function clearAllResults(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function computeStats(
  results: ValidationRoundResult[],
  sessionId?: string
): ValidationSessionStats {
  const filtered = sessionId
    ? results.filter((r) => r.sessionId === sessionId)
    : results;

  const totalRounds = filtered.length;
  const correctRounds = filtered.filter((r) => r.correct).length;
  const accuracy = totalRounds > 0 ? correctRounds / totalRounds : 0;
  const meanResponseTimeMs =
    totalRounds > 0
      ? filtered.reduce((sum, r) => sum + r.responseTimeMs, 0) / totalRounds
      : 0;

  const byPc: ValidationSessionStats['byPc'] = {};
  const byDifficulty: ValidationSessionStats['byDifficulty'] = {
    easy: { total: 0, correct: 0, accuracy: 0 },
    medium: { total: 0, correct: 0, accuracy: 0 },
    hard: { total: 0, correct: 0, accuracy: 0 },
  };

  for (const result of filtered) {
    if (!byPc[result.pcId]) {
      byPc[result.pcId] = { total: 0, correct: 0, accuracy: 0 };
    }
    byPc[result.pcId].total++;
    if (result.correct) byPc[result.pcId].correct++;

    byDifficulty[result.difficulty].total++;
    if (result.correct) byDifficulty[result.difficulty].correct++;
  }

  for (const pcId of Object.keys(byPc)) {
    const entry = byPc[Number(pcId)];
    entry.accuracy = entry.total > 0 ? entry.correct / entry.total : 0;
  }

  for (const diff of Object.keys(byDifficulty) as Difficulty[]) {
    const entry = byDifficulty[diff];
    entry.accuracy = entry.total > 0 ? entry.correct / entry.total : 0;
  }

  return {
    totalRounds,
    correctRounds,
    accuracy,
    meanResponseTimeMs,
    byPc,
    byDifficulty,
  };
}

export function buildRoundResult(params: {
  sessionId: string;
  pcId: number;
  pcLabel: string;
  difficulty: Difficulty;
  dreamIds: [number, number, number];
  scores: [number, number, number];
  majorityPole: ValidationRoundResult['majorityPole'];
  oddPosition: 0 | 1 | 2;
  userChoice: 0 | 1 | 2;
  responseTimeMs: number;
  tripletSpread: number;
  oddSeparation: number;
}): ValidationRoundResult {
  return {
    id: generateId(),
    sessionId: params.sessionId,
    timestamp: new Date().toISOString(),
    pcId: params.pcId,
    pcLabel: params.pcLabel,
    difficulty: params.difficulty,
    dreamIds: params.dreamIds,
    scores: params.scores,
    majorityPole: params.majorityPole,
    oddPosition: params.oddPosition,
    userChoice: params.userChoice,
    correct: params.userChoice === params.oddPosition,
    responseTimeMs: params.responseTimeMs,
    tripletSpread: params.tripletSpread,
    oddSeparation: params.oddSeparation,
  };
}

function escapeCsv(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCSV(results: ValidationRoundResult[]): string {
  const headers = [
    'id',
    'sessionId',
    'timestamp',
    'pcId',
    'pcLabel',
    'difficulty',
    'dreamId1',
    'dreamId2',
    'dreamId3',
    'score1',
    'score2',
    'score3',
    'majorityPole',
    'oddPosition',
    'userChoice',
    'correct',
    'responseTimeMs',
    'tripletSpread',
    'oddSeparation',
  ];

  const rows = results.map((r) =>
    [
      r.id,
      r.sessionId,
      r.timestamp,
      r.pcId,
      r.pcLabel,
      r.difficulty,
      r.dreamIds[0],
      r.dreamIds[1],
      r.dreamIds[2],
      r.scores[0].toFixed(4),
      r.scores[1].toFixed(4),
      r.scores[2].toFixed(4),
      r.majorityPole,
      r.oddPosition,
      r.userChoice,
      r.correct,
      r.responseTimeMs,
      r.tripletSpread.toFixed(4),
      r.oddSeparation.toFixed(4),
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function exportToJSON(results: ValidationRoundResult[]): string {
  return JSON.stringify(results, null, 2);
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
