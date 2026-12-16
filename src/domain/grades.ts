import type { Grade } from './types';

export type GradeLike = Pick<Grade, 'value' | 'weight'>;

const EPSILON = 1e-9;

export function roundGrade(value: number): number {
  return Math.round((value + EPSILON) * 10) / 10;
}

/** Rondt naar boven af op één decimaal: nodig om een doel écht te halen. */
export function ceilGrade(value: number): number {
  return Math.ceil((value - EPSILON) * 10) / 10;
}

export function clampGrade(value: number): number {
  return Math.min(10, Math.max(1, value));
}

export function formatGrade(value: number | null | undefined, decimals = 1): string {
  if (value == null || !Number.isFinite(value)) return '–';
  return value.toFixed(decimals).replace('.', ',');
}

export function formatSignedGrade(delta: number): string {
  const rounded = roundGrade(delta);
  if (rounded === 0) return '0,0';
  return `${rounded > 0 ? '+' : '−'}${formatGrade(Math.abs(rounded))}`;
}

export function totalWeight(grades: GradeLike[]): number {
  return grades.reduce((sum, grade) => sum + Math.max(0, grade.weight), 0);
}

export function totalPoints(grades: GradeLike[]): number {
  return grades.reduce((sum, grade) => sum + grade.value * Math.max(0, grade.weight), 0);
}

export function weightedAverageExact(grades: GradeLike[]): number | null {
  const weight = totalWeight(grades);
  if (weight <= 0) return null;
  return totalPoints(grades) / weight;
}

export function weightedAverage(grades: GradeLike[]): number | null {
  const average = weightedAverageExact(grades);
  return average == null ? null : roundGrade(average);
}

export type RequiredGradeResult = {
  feasible: boolean;
  /** Naar boven afgerond op 1 decimaal; null als het niet haalbaar is. */
  grade: number | null;
  exact: number;
  currentAverage: number | null;
  alreadyMet: boolean;
  message: string;
};

export function requiredGrade(
  grades: GradeLike[],
  target: number,
  newWeight: number,
): RequiredGradeResult {
  const safeTarget = clampGrade(target);
  const safeWeight = Math.max(0.1, newWeight);
  const currentWeight = totalWeight(grades);
  const currentPoints = totalPoints(grades);
  const currentAverageExact = currentWeight > 0 ? currentPoints / currentWeight : null;
  const alreadyMet = currentAverageExact != null && currentAverageExact >= safeTarget;

  if (currentWeight === 0) {
    return {
      feasible: true,
      grade: roundGrade(safeTarget),
      exact: safeTarget,
      currentAverage: null,
      alreadyMet: false,
      message: `Je hebt nog geen cijfers. Je hebt minimaal een ${formatGrade(safeTarget)} nodig.`,
    };
  }

  const total = currentWeight + safeWeight;
  const requiredExact = (safeTarget * total - currentPoints) / safeWeight;

  if (requiredExact <= 1) {
    return {
      feasible: true,
      grade: 1,
      exact: requiredExact,
      currentAverage: roundGrade(currentAverageExact ?? 0),
      alreadyMet,
      message: 'Zelfs met een 1,0 haal je je doel. Mooi op koers.',
    };
  }

  if (requiredExact > 10) {
    return {
      feasible: false,
      grade: null,
      exact: requiredExact,
      currentAverage: roundGrade(currentAverageExact ?? 0),
      alreadyMet,
      message: `Niet haalbaar met één toets van weging ${formatGrade(safeWeight, 1)}. Je zou een ${formatGrade(requiredExact)} nodig hebben.`,
    };
  }

  const grade = clampGrade(ceilGrade(requiredExact));
  return {
    feasible: true,
    grade,
    exact: requiredExact,
    currentAverage: roundGrade(currentAverageExact ?? 0),
    alreadyMet,
    message: alreadyMet
      ? `Je staat al boven je doel. Met een ${formatGrade(grade)} blijf je op koers.`
      : `Je hebt minimaal een ${formatGrade(grade)} nodig voor deze toets.`,
  };
}

export function whatIfAverage(
  grades: GradeLike[],
  hypotheticalGrade: number,
  newWeight: number,
): number | null {
  const weight = Math.max(0.1, newWeight);
  const combined = [...grades, { value: clampGrade(hypotheticalGrade), weight }];
  return weightedAverage(combined);
}

export function gradesForSubject(grades: Grade[], subjectId: string): Grade[] {
  return grades
    .filter((grade) => grade.subjectId === subjectId)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function trendValues(grades: Grade[]): number[] {
  return [...grades]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((grade) => grade.value);
}
