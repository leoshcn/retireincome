import { DIVISOR_MONTHS_TABLE } from './constants';
import type { EmployeeCategory, StatutoryRetirementResult } from './types';

function toYearMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

function fromYearMonthIndex(totalMonths: number): { year: number; month: number } {
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  return { year, month };
}

/**
 * National 2025 reform minimum contribution years based on retirement year:
 * - <= 2029: 15 years
 * - 2030..2038: +0.5 year per calendar year
 * - >= 2039: 20 years
 */
export function getMinContributionYears(retireYear: number): number {
  if (retireYear <= 2029) {
    return 15;
  }
  if (retireYear >= 2039) {
    return 20;
  }
  return 15 + (retireYear - 2029) * 0.5;
}

/**
 * Look up national personal account divisor months (计发月数) for a given age.
 * Uses floor of integer age, clamped to [40, 70].
 */
export function getDivisorMonths(ageYears: number): number {
  const clampedAge = Math.min(70, Math.max(40, Math.floor(ageYears)));
  return DIVISOR_MONTHS_TABLE[clampedAge] ?? 139;
}

/**
 * Compute statutory delayed retirement date under the 2025 gradual delayed retirement policy.
 */
export function calculateStatutoryRetirement(
  birthYear: number,
  birthMonth: number,
  category: EmployeeCategory,
): StatutoryRetirementResult {
  const safeBirthMonth = Math.min(12, Math.max(1, Math.round(birthMonth)));
  const birthIdx = toYearMonthIndex(birthYear, safeBirthMonth);

  let originalAgeYears: number;
  let delayMonths = 0;

  if (category === 'male') {
    originalAgeYears = 60;
    const startIdx = toYearMonthIndex(1965, 1);
    const endIdx = toYearMonthIndex(1976, 12);
    if (birthIdx >= startIdx && birthIdx <= endIdx) {
      delayMonths = Math.floor((birthIdx - startIdx) / 4) + 1;
    } else if (birthIdx > endIdx) {
      delayMonths = 36;
    }
  } else if (category === 'female_55') {
    originalAgeYears = 55;
    const startIdx = toYearMonthIndex(1970, 1);
    const endIdx = toYearMonthIndex(1981, 12);
    if (birthIdx >= startIdx && birthIdx <= endIdx) {
      delayMonths = Math.floor((birthIdx - startIdx) / 4) + 1;
    } else if (birthIdx > endIdx) {
      delayMonths = 36;
    }
  } else {
    // female_50
    originalAgeYears = 50;
    const startIdx = toYearMonthIndex(1975, 1);
    const endIdx = toYearMonthIndex(1984, 12);
    if (birthIdx >= startIdx && birthIdx <= endIdx) {
      delayMonths = Math.floor((birthIdx - startIdx) / 2) + 1;
    } else if (birthIdx > endIdx) {
      delayMonths = 60;
    }
  }

  const totalAgeMonths = originalAgeYears * 12 + delayMonths;
  const retireIdx = birthIdx + totalAgeMonths;
  const { year: retireYear, month: retireMonth } = fromYearMonthIndex(retireIdx);

  return {
    effectiveCategory: category,
    originalAgeYears,
    delayMonths,
    retireYear,
    retireMonth,
    retireAgeYears: totalAgeMonths / 12,
    retireAgeWholeYears: Math.floor(totalAgeMonths / 12),
    retireAgeRemainingMonths: totalAgeMonths % 12,
    minContributionYears: getMinContributionYears(retireYear),
  };
}
