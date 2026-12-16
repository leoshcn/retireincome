import {
  ENTERPRISE_PERSONAL_RATE,
  FLEX_PERSONAL_RATE,
  MAX_CONTRIBUTION_INDEX,
  MIN_CONTRIBUTION_INDEX,
  PERSONAL_ACCOUNT_CREDIT_RATE,
  STANDARD_FLEX_TIERS,
} from './constants';
import {
  calculateStatutoryRetirement,
  getDivisorMonths,
  getMinContributionYears,
} from './retirementPolicy';
import type {
  BaseClampStatus,
  CalculatorInput,
  EmployeeCategory,
  FlexComparisonSummary,
  PensionCalculationReport,
  PensionScenarioResult,
  TierComparisonRow,
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function toYearMonthIndex(year: number, month: number): number {
  return year * 12 + (month - 1);
}

function fromYearMonthIndex(totalMonths: number): { year: number; month: number } {
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  return { year, month };
}

/**
 * Run a single Shanghai pension projection scenario.
 */
export function calculatePensionScenario(input: CalculatorInput): PensionScenarioResult {
  const currentYear = Math.round(input.currentYear);
  const currentMonth = clamp(Math.round(input.currentMonth), 1, 12);
  const currentShanghaiBase = Math.max(1, input.currentShanghaiBase);
  const wageGrowthRate = Math.max(-0.2, Math.min(0.3, input.wageGrowthRate));
  const accountInterestRate = Math.max(0, Math.min(0.2, input.accountInterestRate));

  const effectiveCategory: EmployeeCategory =
    input.category === 'female_50' && input.enableFlexTransition && input.applyFlexFemale55Track
      ? 'female_55'
      : input.category;

  const statutory = calculateStatutoryRetirement(
    input.birthYear,
    input.birthMonth,
    effectiveCategory,
  );

  // Determine effective retirement date (statutory vs custom override)
  let effectiveRetireYear = statutory.retireYear;
  let effectiveRetireMonth = statutory.retireMonth;
  let effectiveRetireAgeMonths =
    statutory.retireAgeWholeYears * 12 + statutory.retireAgeRemainingMonths;

  if (input.useCustomRetirementAge) {
    const clampedCustomAge = clamp(input.customRetirementAgeYears, 40, 70);
    effectiveRetireAgeMonths = Math.round(clampedCustomAge * 12);
    const birthIdx = toYearMonthIndex(input.birthYear, clamp(Math.round(input.birthMonth), 1, 12));
    const customDate = fromYearMonthIndex(birthIdx + effectiveRetireAgeMonths);
    effectiveRetireYear = customDate.year;
    effectiveRetireMonth = customDate.month;
  }

  const effectiveRetireAgeYears = effectiveRetireAgeMonths / 12;
  const effectiveRetireAgeWholeYears = Math.floor(effectiveRetireAgeMonths / 12);
  const effectiveRetireAgeRemainingMonths = effectiveRetireAgeMonths % 12;
  const minContributionYears = getMinContributionYears(effectiveRetireYear);

  // Clamp enterprise base to Shanghai 60%..300% bounds
  const minCurrentBase = currentShanghaiBase * MIN_CONTRIBUTION_INDEX;
  const maxCurrentBase = currentShanghaiBase * MAX_CONTRIBUTION_INDEX;
  let enterpriseBaseClampStatus: BaseClampStatus = 'within_bounds';
  if (input.enterpriseMonthlyBase < minCurrentBase) {
    enterpriseBaseClampStatus = 'below_min';
  } else if (input.enterpriseMonthlyBase > maxCurrentBase) {
    enterpriseBaseClampStatus = 'above_max';
  }

  const effectiveEnterpriseMonthlyBase = clamp(
    input.enterpriseMonthlyBase,
    minCurrentBase,
    maxCurrentBase,
  );
  const effectiveEnterpriseIndex = effectiveEnterpriseMonthlyBase / currentShanghaiBase;
  const effectiveFlexTier = clamp(
    input.flexContributionTier,
    MIN_CONTRIBUTION_INDEX,
    MAX_CONTRIBUTION_INDEX,
  );

  const currentIdx = toYearMonthIndex(currentYear, currentMonth);
  const retireIdx = toYearMonthIndex(effectiveRetireYear, effectiveRetireMonth);

  const flexTransitionYear = Math.round(input.flexTransitionYear);
  const flexTransitionAfterRetirement =
    input.enableFlexTransition &&
    (flexTransitionYear > effectiveRetireYear ||
      (flexTransitionYear === effectiveRetireYear && effectiveRetireMonth === 1));

  // Forward year-by-year projection
  let balance = Math.max(0, input.currentAccountBalance);
  let futureEnterpriseMonths = 0;
  let futureFlexMonths = 0;
  let futureIndexMonths = 0;
  let futureEnterpriseOutOfPocket = 0;
  let futureFlexOutOfPocket = 0;

  if (retireIdx > currentIdx) {
    for (let y = currentYear; y <= effectiveRetireYear; y++) {
      const startMonth = y === currentYear ? currentMonth : 1;
      const endMonthExclusive = y === effectiveRetireYear ? effectiveRetireMonth : 13;
      const monthsInYear = Math.max(0, endMonthExclusive - startMonth);
      if (monthsInYear === 0) {
        continue;
      }

      const socialBaseY = currentShanghaiBase * Math.pow(1 + wageGrowthRate, y - currentYear);
      const isFlexYear = input.enableFlexTransition && y >= flexTransitionYear;
      const yearIndex = isFlexYear ? effectiveFlexTier : effectiveEnterpriseIndex;
      const monthlyBaseY = socialBaseY * yearIndex;

      const yearAccountContrib = monthlyBaseY * PERSONAL_ACCOUNT_CREDIT_RATE * monthsInYear;
      const personalRate = isFlexYear ? FLEX_PERSONAL_RATE : ENTERPRISE_PERSONAL_RATE;
      const yearPersonalOutOfPocket = monthlyBaseY * personalRate * monthsInYear;

      // Compound existing balance for monthsInYear and credit mid-period interest on new contributions
      balance =
        balance * (1 + accountInterestRate * (monthsInYear / 12)) +
        yearAccountContrib * (1 + accountInterestRate * (monthsInYear / 24));

      futureIndexMonths += yearIndex * monthsInYear;
      if (isFlexYear) {
        futureFlexMonths += monthsInYear;
        futureFlexOutOfPocket += yearPersonalOutOfPocket;
      } else {
        futureEnterpriseMonths += monthsInYear;
        futureEnterpriseOutOfPocket += yearPersonalOutOfPocket;
      }
    }
  }

  const pastMonths = Math.max(0, Math.round(input.pastContributionMonths));
  const pastYears = pastMonths / 12;
  const pastAvgIndex = clamp(input.pastAvgIndex, MIN_CONTRIBUTION_INDEX, MAX_CONTRIBUTION_INDEX);

  const futureMonths = futureEnterpriseMonths + futureFlexMonths;
  const totalMonths = pastMonths + futureMonths;
  const totalContributionYears = totalMonths / 12;

  const averageContributionIndex =
    totalMonths > 0 ? (pastMonths * pastAvgIndex + futureIndexMonths) / totalMonths : 0;

  const yearsUntilRetireYear = Math.max(0, effectiveRetireYear - currentYear);
  const retirementCalcBase =
    currentShanghaiBase * Math.pow(1 + wageGrowthRate, yearsUntilRetireYear);

  const divisorMonths = getDivisorMonths(effectiveRetireAgeYears);

  const basicPension =
    retirementCalcBase * ((1 + averageContributionIndex) / 2) * totalContributionYears * 0.01;
  const personalAccountPension = balance / divisorMonths;
  const totalMonthlyPension = basicPension + personalAccountPension;

  const yearsToRetirement = futureMonths / 12;
  const discountFactor = Math.pow(1 + wageGrowthRate, yearsToRetirement);
  const presentValueMonthlyPension =
    discountFactor > 0 ? totalMonthlyPension / discountFactor : totalMonthlyPension;

  const isEligible = totalContributionYears >= minContributionYears - 1e-9;
  const shortfallYears = isEligible ? 0 : Math.max(0, minContributionYears - totalContributionYears);

  const totalFutureOutOfPocket = futureEnterpriseOutOfPocket + futureFlexOutOfPocket;
  const paybackYears =
    totalMonthlyPension > 0 ? totalFutureOutOfPocket / (totalMonthlyPension * 12) : null;

  return {
    statutory,
    effectiveRetireYear,
    effectiveRetireMonth,
    effectiveRetireAgeYears,
    effectiveRetireAgeWholeYears,
    effectiveRetireAgeRemainingMonths,
    minContributionYears,
    isEligible,
    shortfallYears,

    pastContributionYears: pastYears,
    futureEnterpriseYears: futureEnterpriseMonths / 12,
    futureFlexYears: futureFlexMonths / 12,
    totalContributionYears,
    averageContributionIndex,

    enterpriseBaseClampStatus,
    effectiveEnterpriseMonthlyBase,
    effectiveEnterpriseIndex,
    flexTransitionAfterRetirement,

    retirementCalcBase,
    finalAccountBalance: balance,
    divisorMonths,
    basicPension,
    personalAccountPension,
    totalMonthlyPension,

    presentValueMonthlyPension,

    futureEnterpriseOutOfPocket,
    futureFlexOutOfPocket,
    totalFutureOutOfPocket,
    paybackYears,
  };
}

/**
 * Full report including primary scenario, stay-in-enterprise comparison, and flexible tier sensitivity.
 */
export function calculatePensionReport(input: CalculatorInput): PensionCalculationReport {
  const primary = calculatePensionScenario(input);

  if (!input.enableFlexTransition) {
    return {
      primary,
      comparison: null,
      tierComparisons: [],
    };
  }

  // Baseline: staying as an enterprise employee with original category (no flex transition)
  const stayInEnterprise = calculatePensionScenario({
    ...input,
    enableFlexTransition: false,
    applyFlexFemale55Track: false,
  });

  const monthlyPensionDelta = primary.totalMonthlyPension - stayInEnterprise.totalMonthlyPension;
  const monthlyPensionDeltaPercent =
    stayInEnterprise.totalMonthlyPension > 0
      ? monthlyPensionDelta / stayInEnterprise.totalMonthlyPension
      : 0;

  const comparison: FlexComparisonSummary = {
    stayInEnterprise,
    monthlyPensionDelta,
    monthlyPensionDeltaPercent,
    presentValueDelta:
      primary.presentValueMonthlyPension - stayInEnterprise.presentValueMonthlyPension,
    futureOutOfPocketDelta: primary.totalFutureOutOfPocket - stayInEnterprise.totalFutureOutOfPocket,
  };

  // Tier sensitivity rows: 60%, 100%, 200%, plus selected tier if custom
  const selectedTier = Number(
    clamp(input.flexContributionTier, MIN_CONTRIBUTION_INDEX, MAX_CONTRIBUTION_INDEX).toFixed(2),
  );
  const tiersSet = new Set<number>([...STANDARD_FLEX_TIERS, selectedTier]);
  const sortedTiers = Array.from(tiersSet).sort((a, b) => a - b);

  const currentBase = Math.max(1, input.currentShanghaiBase);
  const tierComparisons: TierComparisonRow[] = sortedTiers.map((tier) => {
    const isSelected = Math.abs(tier - selectedTier) < 1e-6;
    const scenario = isSelected
      ? primary
      : calculatePensionScenario({
          ...input,
          flexContributionTier: tier,
        });

    return {
      tier,
      isSelected,
      currentMonthlyFlexPayment: currentBase * tier * FLEX_PERSONAL_RATE,
      totalMonthlyPension: scenario.totalMonthlyPension,
      presentValueMonthlyPension: scenario.presentValueMonthlyPension,
      totalFutureOutOfPocket: scenario.totalFutureOutOfPocket,
      paybackYears: scenario.paybackYears,
    };
  });

  return {
    primary,
    comparison,
    tierComparisons,
  };
}
