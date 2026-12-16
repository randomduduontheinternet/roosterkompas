import { describe, expect, it } from 'vitest';

import {
  ceilGrade,
  formatGrade,
  formatSignedGrade,
  requiredGrade,
  roundGrade,
  weightedAverage,
  whatIfAverage,
} from './grades';

describe('gewogen gemiddelde', () => {
  it('weegt cijfers op basis van hun weging', () => {
    const average = weightedAverage([
      { value: 6.4, weight: 2 },
      { value: 7.1, weight: 3 },
    ]);
    expect(average).toBe(6.8);
  });

  it('geeft null zonder cijfers of zonder gewicht', () => {
    expect(weightedAverage([])).toBeNull();
    expect(weightedAverage([{ value: 7, weight: 0 }])).toBeNull();
  });
});

describe('benodigd cijfer', () => {
  it('berekent het cijfer dat nodig is om het doel te halen', () => {
    const result = requiredGrade([{ value: 6, weight: 2 }], 7, 2);
    expect(result.feasible).toBe(true);
    expect(result.grade).toBe(8);
    expect(result.alreadyMet).toBe(false);
  });

  it('rondt naar boven af op één decimaal', () => {
    const result = requiredGrade([{ value: 6.4, weight: 2 }], 6.5, 3);
    expect(result.exact).toBeCloseTo(6.5667, 3);
    expect(result.grade).toBe(6.6);
  });

  it('geeft 1,0 als zelfs een 1 voldoende is', () => {
    const result = requiredGrade([{ value: 9.5, weight: 4 }], 6, 1);
    expect(result.feasible).toBe(true);
    expect(result.grade).toBe(1);
  });

  it('meldt onhaalbaar als meer dan een 10 nodig is', () => {
    const result = requiredGrade([{ value: 5, weight: 1 }], 9, 1);
    expect(result.feasible).toBe(false);
    expect(result.grade).toBeNull();
  });

  it('werkt zonder eerdere cijfers', () => {
    const result = requiredGrade([], 6.5, 3);
    expect(result.feasible).toBe(true);
    expect(result.grade).toBe(6.5);
  });

  it('herkent dat het doel al gehaald is', () => {
    const result = requiredGrade([{ value: 8, weight: 2 }], 6.5, 3);
    expect(result.alreadyMet).toBe(true);
    expect(result.message).toContain('boven je doel');
  });
});

describe('wat-als', () => {
  it('berekent het nieuwe gemiddelde met een hypothetisch cijfer', () => {
    expect(whatIfAverage([{ value: 6, weight: 2 }], 7, 2)).toBe(6.5);
  });

  it('begrenst een hypothetisch cijfer tot 1–10', () => {
    expect(whatIfAverage([{ value: 6, weight: 1 }], 12, 1)).toBe(8);
    expect(whatIfAverage([{ value: 6, weight: 1 }], -2, 1)).toBe(3.5);
  });
});

describe('afronding en weergave', () => {
  it('rondt gewone gemiddeldes af op één decimaal', () => {
    expect(roundGrade(6.449)).toBe(6.4);
    expect(roundGrade(6.45)).toBe(6.5);
  });

  it('rondt benodigde cijfers altijd naar boven af', () => {
    expect(ceilGrade(6.001)).toBe(6.1);
    expect(ceilGrade(6.1)).toBe(6.1);
  });

  it('toont Nederlandse cijfers en tekens', () => {
    expect(formatGrade(6.5)).toBe('6,5');
    expect(formatGrade(null)).toBe('–');
    expect(formatSignedGrade(0.3)).toBe('+0,3');
    expect(formatSignedGrade(-0.4)).toBe('−0,4');
  });
});
