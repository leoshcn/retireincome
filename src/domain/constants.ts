import type { CalculatorInput, EmployeeCategory } from './types';

/** 2026 Shanghai pension calculation base reference (CNY/month). */
export const SHANGHAI_DEFAULT_CALC_BASE = 12577;

export const MIN_CONTRIBUTION_INDEX = 0.6;
export const MAX_CONTRIBUTION_INDEX = 3.0;

/** 8% of contribution base is credited to the personal account for both enterprise & flex. */
export const PERSONAL_ACCOUNT_CREDIT_RATE = 0.08;

/** Out-of-pocket personal contribution rates. */
export const ENTERPRISE_PERSONAL_RATE = 0.08;
export const FLEX_PERSONAL_RATE = 0.20;

export const STANDARD_FLEX_TIERS = [0.6, 1.0, 2.0] as const;

export const EMPLOYEE_CATEGORY_LABELS: Record<EmployeeCategory, string> = {
  male: '男职工（原 60 岁）',
  female_55: '女管理/技术岗（原 55 岁）',
  female_50: '女生产操作岗（原 50 岁）',
};

/**
 * National standard personal account pension divisor months (计发月数)
 * indexed by integer retirement age (40–70).
 */
export const DIVISOR_MONTHS_TABLE: Record<number, number> = {
  40: 233,
  41: 230,
  42: 226,
  43: 223,
  44: 220,
  45: 216,
  46: 212,
  47: 208,
  48: 204,
  49: 199,
  50: 195,
  51: 190,
  52: 185,
  53: 180,
  54: 175,
  55: 170,
  56: 164,
  57: 158,
  58: 152,
  59: 145,
  60: 139,
  61: 132,
  62: 125,
  63: 117,
  64: 109,
  65: 101,
  66: 93,
  67: 84,
  68: 75,
  69: 65,
  70: 56,
};

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
  birthYear: 1990,
  birthMonth: 6,
  category: 'male',
  useCustomRetirementAge: false,
  customRetirementAgeYears: 63,
  applyFlexFemale55Track: true,

  currentYear: 2026,
  currentMonth: 1,
  pastContributionMonths: 120,
  currentAccountBalance: 100000,
  pastAvgIndex: 1.0,

  enterpriseMonthlyBase: 15000,

  enableFlexTransition: true,
  flexTransitionYear: 2031,
  flexContributionTier: 0.6,

  currentShanghaiBase: SHANGHAI_DEFAULT_CALC_BASE,
  wageGrowthRate: 0.03,
  accountInterestRate: 0.03,
};
