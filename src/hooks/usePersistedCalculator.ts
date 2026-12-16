import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CALCULATOR_INPUT } from '../domain/constants';
import type { CalculatorInput } from '../domain/types';

const STORAGE_KEY = 'shanghai_pension_mvp_v1';

function parseStoredInput(raw: string | null): CalculatorInput {
  if (!raw) {
    return DEFAULT_CALCULATOR_INPUT;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<CalculatorInput> & {
      pastContributionYears?: unknown;
    };
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_CALCULATOR_INPUT;
    }

    // Migrate legacy pastContributionYears -> pastContributionMonths
    const migratedPastMonths =
      typeof parsed.pastContributionMonths === 'number' &&
      Number.isFinite(parsed.pastContributionMonths)
        ? parsed.pastContributionMonths
        : typeof parsed.pastContributionYears === 'number' &&
            Number.isFinite(parsed.pastContributionYears)
          ? Math.round(parsed.pastContributionYears * 12)
          : DEFAULT_CALCULATOR_INPUT.pastContributionMonths;

    const merged: CalculatorInput = {
      ...DEFAULT_CALCULATOR_INPUT,
      ...parsed,
      pastContributionMonths: migratedPastMonths,
    };

    // Sanitize numeric fields so corrupted storage never yields NaN
    const numKeys: (keyof CalculatorInput)[] = [
      'birthYear',
      'birthMonth',
      'customRetirementAgeYears',
      'currentYear',
      'currentMonth',
      'pastContributionMonths',
      'currentAccountBalance',
      'pastAvgIndex',
      'enterpriseMonthlyBase',
      'flexTransitionYear',
      'flexContributionTier',
      'currentShanghaiBase',
      'wageGrowthRate',
      'accountInterestRate',
    ];

    for (const key of numKeys) {
      const value = merged[key];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        (merged as unknown as Record<string, unknown>)[key] = DEFAULT_CALCULATOR_INPUT[key];
      }
    }

    if (
      merged.category !== 'male' &&
      merged.category !== 'female_55' &&
      merged.category !== 'female_50'
    ) {
      merged.category = DEFAULT_CALCULATOR_INPUT.category;
    }

    return merged;
  } catch {
    return DEFAULT_CALCULATOR_INPUT;
  }
}

export function usePersistedCalculator() {
  const [input, setInput] = useState<CalculatorInput>(() => {
    if (typeof window === 'undefined') {
      return DEFAULT_CALCULATOR_INPUT;
    }
    return parseStoredInput(window.localStorage.getItem(STORAGE_KEY));
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }, [input]);

  const updateField = useCallback(
    <K extends keyof CalculatorInput>(key: K, value: CalculatorInput[K]) => {
      setInput((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const resetToDefaults = useCallback(() => {
    setInput(DEFAULT_CALCULATOR_INPUT);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { input, updateField, resetToDefaults };
}
