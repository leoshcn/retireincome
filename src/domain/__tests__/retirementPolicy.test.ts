import { describe, expect, it } from 'vitest';
import {
  calculateStatutoryRetirement,
  getDivisorMonths,
  getMinContributionYears,
} from '../retirementPolicy';

describe('retirementPolicy — 2025 gradual delayed retirement', () => {
  it('computes male cohort boundaries accurately (60 -> 63)', () => {
    const before = calculateStatutoryRetirement(1964, 12, 'male');
    expect(before.delayMonths).toBe(0);
    expect(before.retireYear).toBe(2024);
    expect(before.retireMonth).toBe(12);
    expect(before.retireAgeWholeYears).toBe(60);
    expect(before.retireAgeRemainingMonths).toBe(0);

    const firstDelay = calculateStatutoryRetirement(1965, 1, 'male');
    expect(firstDelay.delayMonths).toBe(1);
    expect(firstDelay.retireYear).toBe(2025);
    expect(firstDelay.retireMonth).toBe(2);

    const lastGradual = calculateStatutoryRetirement(1976, 12, 'male');
    expect(lastGradual.delayMonths).toBe(36);
    expect(lastGradual.retireYear).toBe(2039);
    expect(lastGradual.retireMonth).toBe(12);
    expect(lastGradual.retireAgeWholeYears).toBe(63);
    expect(lastGradual.retireAgeRemainingMonths).toBe(0);

    const capped = calculateStatutoryRetirement(1990, 6, 'male');
    expect(capped.delayMonths).toBe(36);
    expect(capped.retireYear).toBe(2053);
    expect(capped.retireMonth).toBe(6);
    expect(capped.retireAgeWholeYears).toBe(63);
  });

  it('computes female_55 cohort boundaries accurately (55 -> 58)', () => {
    const before = calculateStatutoryRetirement(1969, 12, 'female_55');
    expect(before.delayMonths).toBe(0);
    expect(before.retireYear).toBe(2024);
    expect(before.retireMonth).toBe(12);

    const firstDelay = calculateStatutoryRetirement(1970, 1, 'female_55');
    expect(firstDelay.delayMonths).toBe(1);
    expect(firstDelay.retireYear).toBe(2025);
    expect(firstDelay.retireMonth).toBe(2);

    const lastGradual = calculateStatutoryRetirement(1981, 12, 'female_55');
    expect(lastGradual.delayMonths).toBe(36);
    expect(lastGradual.retireYear).toBe(2039);
    expect(lastGradual.retireMonth).toBe(12);
    expect(lastGradual.retireAgeWholeYears).toBe(58);

    const capped = calculateStatutoryRetirement(1985, 3, 'female_55');
    expect(capped.delayMonths).toBe(36);
    expect(capped.retireYear).toBe(2043);
    expect(capped.retireMonth).toBe(3);
  });

  it('computes female_50 cohort boundaries accurately (50 -> 55)', () => {
    const before = calculateStatutoryRetirement(1974, 12, 'female_50');
    expect(before.delayMonths).toBe(0);
    expect(before.retireYear).toBe(2024);
    expect(before.retireMonth).toBe(12);

    const firstDelay = calculateStatutoryRetirement(1975, 1, 'female_50');
    expect(firstDelay.delayMonths).toBe(1);
    expect(firstDelay.retireYear).toBe(2025);
    expect(firstDelay.retireMonth).toBe(2);

    const lastGradual = calculateStatutoryRetirement(1984, 12, 'female_50');
    expect(lastGradual.delayMonths).toBe(60);
    expect(lastGradual.retireYear).toBe(2039);
    expect(lastGradual.retireMonth).toBe(12);
    expect(lastGradual.retireAgeWholeYears).toBe(55);

    const capped = calculateStatutoryRetirement(1990, 5, 'female_50');
    expect(capped.delayMonths).toBe(60);
    expect(capped.retireYear).toBe(2045);
    expect(capped.retireMonth).toBe(5);
  });

  it('computes statutory minimum contribution years (15 -> 20)', () => {
    expect(getMinContributionYears(2025)).toBe(15);
    expect(getMinContributionYears(2029)).toBe(15);
    expect(getMinContributionYears(2030)).toBe(15.5);
    expect(getMinContributionYears(2031)).toBe(16);
    expect(getMinContributionYears(2038)).toBe(19.5);
    expect(getMinContributionYears(2039)).toBe(20);
    expect(getMinContributionYears(2050)).toBe(20);
  });

  it('returns official divisor months for standard retirement ages', () => {
    expect(getDivisorMonths(50)).toBe(195);
    expect(getDivisorMonths(55)).toBe(170);
    expect(getDivisorMonths(58)).toBe(152);
    expect(getDivisorMonths(60)).toBe(139);
    expect(getDivisorMonths(63)).toBe(117);
    expect(getDivisorMonths(65)).toBe(101);
    // Clamping boundaries
    expect(getDivisorMonths(35)).toBe(233);
    expect(getDivisorMonths(75)).toBe(56);
  });
});
