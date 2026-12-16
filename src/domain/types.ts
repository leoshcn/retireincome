export type EmployeeCategory = 'male' | 'female_55' | 'female_50';

export type BaseClampStatus = 'below_min' | 'above_max' | 'within_bounds';

export interface CalculatorInput {
  // Personal & Policy
  birthYear: number;
  birthMonth: number;
  category: EmployeeCategory;
  useCustomRetirementAge: boolean;
  customRetirementAgeYears: number;
  applyFlexFemale55Track: boolean;

  // Current Accumulated State (from Suishenban / 随申办)
  currentYear: number;
  currentMonth: number;
  pastContributionMonths: number;
  currentAccountBalance: number; // 随申办显示为「养老金本息总额」
  pastAvgIndex: number;

  // Future Phase 1: Enterprise Employee
  enterpriseMonthlyBase: number;

  // Future Phase 2: Flexible Employment Transition
  enableFlexTransition: boolean;
  flexTransitionYear: number;
  flexContributionTier: number; // 0.6 .. 3.0

  // Macro Assumptions
  currentShanghaiBase: number; // CNY/month (2026 default: 12577)
  wageGrowthRate: number; // decimal, e.g. 0.03
  accountInterestRate: number; // decimal, e.g. 0.03
}

export interface StatutoryRetirementResult {
  effectiveCategory: EmployeeCategory;
  originalAgeYears: number;
  delayMonths: number;
  retireYear: number;
  retireMonth: number;
  retireAgeYears: number; // e.g. 62.5
  retireAgeWholeYears: number;
  retireAgeRemainingMonths: number;
  minContributionYears: number;
}

export interface PensionScenarioResult {
  // Retirement timing & eligibility
  statutory: StatutoryRetirementResult;
  effectiveRetireYear: number;
  effectiveRetireMonth: number;
  effectiveRetireAgeYears: number;
  effectiveRetireAgeWholeYears: number;
  effectiveRetireAgeRemainingMonths: number;
  minContributionYears: number;
  isEligible: boolean;
  shortfallYears: number;

  // Contribution summary
  pastContributionYears: number;
  futureEnterpriseYears: number;
  futureFlexYears: number;
  totalContributionYears: number;
  averageContributionIndex: number;

  // Base clamping & notices
  enterpriseBaseClampStatus: BaseClampStatus;
  effectiveEnterpriseMonthlyBase: number;
  effectiveEnterpriseIndex: number;
  flexTransitionAfterRetirement: boolean;

  // Pension breakdown (nominal CNY/month at retirement)
  retirementCalcBase: number;
  finalAccountBalance: number;
  divisorMonths: number;
  basicPension: number;
  personalAccountPension: number;
  totalMonthlyPension: number;

  // Present-value reference (discounted by wageGrowthRate)
  presentValueMonthlyPension: number;

  // Out-of-pocket costs & payback
  futureEnterpriseOutOfPocket: number;
  futureFlexOutOfPocket: number;
  totalFutureOutOfPocket: number;
  paybackYears: number | null; // null if totalMonthlyPension <= 0
}

export interface FlexComparisonSummary {
  stayInEnterprise: PensionScenarioResult;
  monthlyPensionDelta: number; // primary - stay
  monthlyPensionDeltaPercent: number; // (primary - stay) / stay
  presentValueDelta: number;
  futureOutOfPocketDelta: number; // primary - stay
}

export interface TierComparisonRow {
  tier: number; // e.g. 0.6, 1.0, 2.0
  isSelected: boolean;
  currentMonthlyFlexPayment: number; // today's 20% monthly out-of-pocket
  totalMonthlyPension: number;
  presentValueMonthlyPension: number;
  totalFutureOutOfPocket: number;
  paybackYears: number | null;
}

export interface PensionCalculationReport {
  primary: PensionScenarioResult;
  comparison: FlexComparisonSummary | null;
  tierComparisons: TierComparisonRow[];
}
