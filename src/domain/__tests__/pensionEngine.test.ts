import { describe, expect, it } from 'vitest';
import { DEFAULT_CALCULATOR_INPUT, SHANGHAI_DEFAULT_CALC_BASE } from '../constants';
import { calculatePensionReport, calculatePensionScenario } from '../pensionEngine';
import type { CalculatorInput } from '../types';

describe('pensionEngine — Shanghai enterprise & flexible employment calculation', () => {
  it('AC1: matches hand-verified Shanghai basic & personal account formula with zero growth/interest', () => {
    // Retires at age 60 (custom override), 2026-01 -> 2036-01 (10 future years) + 20 past years = 30 years
    // Fixed 1.0 index, 0% wage growth, 0% interest
    const input: CalculatorInput = {
      ...DEFAULT_CALCULATOR_INPUT,
      birthYear: 1976,
      birthMonth: 1,
      category: 'male',
      useCustomRetirementAge: true,
      customRetirementAgeYears: 60,
      currentYear: 2026,
      currentMonth: 1,
      pastContributionMonths: 240,
      currentAccountBalance: 139000,
      pastAvgIndex: 1.0,
      enterpriseMonthlyBase: SHANGHAI_DEFAULT_CALC_BASE, // index = 1.0
      enableFlexTransition: false,
      currentShanghaiBase: SHANGHAI_DEFAULT_CALC_BASE, // 12577
      wageGrowthRate: 0,
      accountInterestRate: 0,
    };

    const res = calculatePensionScenario(input);
    expect(res.totalContributionYears).toBeCloseTo(30, 6);
    expect(res.averageContributionIndex).toBeCloseTo(1.0, 6);
    expect(res.divisorMonths).toBe(139);

    // Basic pension = 12577 * ((1 + 1.0)/2) * 30 * 0.01 = 3773.10
    expect(res.basicPension).toBeCloseTo(3773.1, 2);

    // Personal account balance = 139000 + 12577 * 0.08 * 120 = 139000 + 120739.20 = 259739.20
    const expectedBalance = 139000 + SHANGHAI_DEFAULT_CALC_BASE * 0.08 * 120;
    expect(res.finalAccountBalance).toBeCloseTo(expectedBalance, 2);
    expect(res.personalAccountPension).toBeCloseTo(expectedBalance / 139, 2);
    expect(res.totalMonthlyPension).toBeCloseTo(3773.1 + expectedBalance / 139, 2);
  });

  it('AC2: applies enterprise 8% before transition year and flexible 20% + chosen tier from transition year', () => {
    // 2026-01 to 2036-01 (10 years): 4 years enterprise (2026..2029) at 1.0, 6 years flex (2030..2035) at 0.6
    const input: CalculatorInput = {
      ...DEFAULT_CALCULATOR_INPUT,
      birthYear: 1976,
      birthMonth: 1,
      useCustomRetirementAge: true,
      customRetirementAgeYears: 60,
      currentYear: 2026,
      currentMonth: 1,
      pastContributionMonths: 120,
      currentAccountBalance: 0,
      pastAvgIndex: 1.0,
      enterpriseMonthlyBase: 10000,
      enableFlexTransition: true,
      flexTransitionYear: 2030,
      flexContributionTier: 0.6,
      currentShanghaiBase: 10000,
      wageGrowthRate: 0,
      accountInterestRate: 0,
    };

    const res = calculatePensionScenario(input);
    expect(res.futureEnterpriseYears).toBeCloseTo(4, 6);
    expect(res.futureFlexYears).toBeCloseTo(6, 6);
    expect(res.totalContributionYears).toBeCloseTo(20, 6);

    // Weighted avg index = (10*1.0 + 4*1.0 + 6*0.6) / 20 = 17.6 / 20 = 0.88
    expect(res.averageContributionIndex).toBeCloseTo(0.88, 6);

    // Out of pocket: enterprise 4y * 12 * 10000 * 0.08 = 38400; flex 6y * 12 * 6000 * 0.20 = 86400
    expect(res.futureEnterpriseOutOfPocket).toBeCloseTo(38400, 2);
    expect(res.futureFlexOutOfPocket).toBeCloseTo(86400, 2);
    expect(res.totalFutureOutOfPocket).toBeCloseTo(124800, 2);
  });

  it('clamps enterprise monthly base to 60%-300% Shanghai bounds', () => {
    const low = calculatePensionScenario({
      ...DEFAULT_CALCULATOR_INPUT,
      currentShanghaiBase: 10000,
      enterpriseMonthlyBase: 4000,
    });
    expect(low.enterpriseBaseClampStatus).toBe('below_min');
    expect(low.effectiveEnterpriseMonthlyBase).toBeCloseTo(6000, 2);
    expect(low.effectiveEnterpriseIndex).toBeCloseTo(0.6, 6);

    const high = calculatePensionScenario({
      ...DEFAULT_CALCULATOR_INPUT,
      currentShanghaiBase: 10000,
      enterpriseMonthlyBase: 50000,
    });
    expect(high.enterpriseBaseClampStatus).toBe('above_max');
    expect(high.effectiveEnterpriseMonthlyBase).toBeCloseTo(30000, 2);
    expect(high.effectiveEnterpriseIndex).toBeCloseTo(3.0, 6);
  });

  it('AC4: applies 55->58 track when female_50 switches to flexible employment and opts in', () => {
    const baseInput: CalculatorInput = {
      ...DEFAULT_CALCULATOR_INPUT,
      birthYear: 1990,
      birthMonth: 1,
      category: 'female_50',
      useCustomRetirementAge: false,
      enableFlexTransition: true,
      flexTransitionYear: 2030,
      applyFlexFemale55Track: true,
    };

    const report = calculatePensionReport(baseInput);
    // Primary uses female_55 -> 1990-01 retires at 58 (2048-01)
    expect(report.primary.effectiveRetireAgeWholeYears).toBe(58);
    expect(report.primary.effectiveRetireYear).toBe(2048);

    // Stay-in-enterprise baseline keeps female_50 -> 1990-01 retires at 55 (2045-01)
    expect(report.comparison?.stayInEnterprise.effectiveRetireAgeWholeYears).toBe(55);
    expect(report.comparison?.stayInEnterprise.effectiveRetireYear).toBe(2045);
  });

  it('AC5: flags insufficient contribution years with exact shortfall', () => {
    // Retiring in 2040 requires 20 years; user only accumulates 12 years total
    const res = calculatePensionScenario({
      ...DEFAULT_CALCULATOR_INPUT,
      birthYear: 1977,
      birthMonth: 1, // Male 1977-01 retires 2040-01 (min 20 years)
      category: 'male',
      currentYear: 2035,
      currentMonth: 1,
      pastContributionMonths: 84, // 7 years + 5 future = 12 years total
      enableFlexTransition: false,
    });

    expect(res.minContributionYears).toBe(20);
    expect(res.totalContributionYears).toBeCloseTo(12, 6);
    expect(res.isEligible).toBe(false);
    expect(res.shortfallYears).toBeCloseTo(8, 6);
  });

  it('AC6: generates stay-in-enterprise comparison and sorted 60%/100%/200% tier comparisons', () => {
    const report = calculatePensionReport({
      ...DEFAULT_CALCULATOR_INPUT,
      enableFlexTransition: true,
      flexContributionTier: 1.5, // custom tier should be inserted in sorted order
    });

    expect(report.comparison).not.toBeNull();
    expect(report.tierComparisons.map((r) => r.tier)).toEqual([0.6, 1.0, 1.5, 2.0]);
    const selected = report.tierComparisons.find((r) => r.isSelected);
    expect(selected?.tier).toBe(1.5);
    expect(selected?.totalMonthlyPension).toBeCloseTo(report.primary.totalMonthlyPension, 4);

    // Higher flexible tier must produce strictly higher pension
    expect(report.tierComparisons[3]!.totalMonthlyPension).toBeGreaterThan(
      report.tierComparisons[0]!.totalMonthlyPension,
    );
  });

  it('handles already-retired users gracefully without NaN or negative loops', () => {
    const res = calculatePensionScenario({
      ...DEFAULT_CALCULATOR_INPUT,
      birthYear: 1960,
      birthMonth: 1,
      category: 'male', // retired 2020-01
      currentYear: 2026,
      currentMonth: 1,
      pastContributionMonths: 360,
      currentAccountBalance: 100000,
    });

    expect(res.futureEnterpriseYears).toBe(0);
    expect(res.futureFlexYears).toBe(0);
    expect(res.totalFutureOutOfPocket).toBe(0);
    expect(Number.isFinite(res.totalMonthlyPension)).toBe(true);
    expect(res.totalMonthlyPension).toBeGreaterThan(0);
  });
});
