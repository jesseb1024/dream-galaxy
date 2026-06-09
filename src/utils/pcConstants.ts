import type { Pole, PrincipalComponent } from '../types';

export const PRINCIPAL_COMPONENTS: PrincipalComponent[] = [
  { id: 1, label: 'Peace vs Chaos' },
  { id: 2, label: 'Joy vs Sadness' },
  { id: 3, label: 'Anxiety vs Security' },
  { id: 4, label: 'War vs Peace' },
  { id: 5, label: 'Work vs Leisure' },
  { id: 6, label: 'Primal vs Civilized' },
  { id: 7, label: 'Light vs Darkness' },
  { id: 8, label: 'Movement vs Stillness' },
  { id: 9, label: 'Connection vs Isolation' },
  { id: 10, label: 'Transformation vs Stability' },
];

export const NEAR_ZERO_THRESHOLD = 0.05;

export function parsePoleLabel(label: string): { positive: string; negative: string } {
  const parts = label.split(' vs ');
  if (parts.length >= 2) {
    return { positive: parts[0].trim(), negative: parts.slice(1).join(' vs ').trim() };
  }
  return { positive: label, negative: label };
}

export function getPoleForScore(score: number): Pole {
  return score >= 0 ? 'positive' : 'negative';
}

export function getPoleName(pc: PrincipalComponent, pole: Pole): string {
  const { positive, negative } = parsePoleLabel(pc.label);
  return pole === 'positive' ? positive : negative;
}

export function getPCById(pcId: number): PrincipalComponent | undefined {
  return PRINCIPAL_COMPONENTS.find((pc) => pc.id === pcId);
}
