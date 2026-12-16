import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CALCULATOR_INPUT,
  DIVISOR_MONTHS_TABLE,
  ENTERPRISE_PERSONAL_RATE,
  FLEX_PERSONAL_RATE,
  MAX_CONTRIBUTION_INDEX,
  MIN_CONTRIBUTION_INDEX,
  PERSONAL_ACCOUNT_CREDIT_RATE,
  SHANGHAI_DEFAULT_CALC_BASE,
} from '../../domain/constants';
import { calculatePensionReport } from '../../domain/pensionEngine';
import {
  buildRuleVerificationMarkdown,
  getRuleVerificationFilename,
} from '../ruleVerificationExport';

describe('ruleVerificationExport', () => {
  const fixedDate = new Date(2026, 11, 16); // 2026-12-16 local

  it('formats export filename with local YYYY-MM-DD date', () => {
    expect(getRuleVerificationFilename(fixedDate)).toBe('shanghai-pension-rules-2026-12-16.md');
  });

  it('exports pure system rules and verification prompt without user personal data by default', () => {
    const customInput = {
      ...DEFAULT_CALCULATOR_INPUT,
      birthYear: 1988,
      birthMonth: 11,
      currentAccountBalance: 234567,
      enterpriseMonthlyBase: 19876,
    };
    const report = calculatePensionReport(customInput);

    const md = buildRuleVerificationMarkdown({
      includeUserCase: false,
      input: customInput,
      report,
      exportDate: fixedDate,
    });

    // Metadata & prompt instructions
    expect(md).toContain('导出日期：2026-12-16');
    expect(md).toContain('给 AI Agent 的核验任务指令');
    expect(md).toContain('汇总核验表');

    // Policy constants sourced from constants.ts
    expect(md).toContain(SHANGHAI_DEFAULT_CALC_BASE.toLocaleString('zh-CN'));
    expect(md).toContain(`${Math.round(MIN_CONTRIBUTION_INDEX * 100)}% – ${Math.round(MAX_CONTRIBUTION_INDEX * 100)}%`);
    expect(md).toContain(`${Math.round(PERSONAL_ACCOUNT_CREDIT_RATE * 100)}%`);
    expect(md).toContain(`${Math.round(ENTERPRISE_PERSONAL_RATE * 100)}%`);
    expect(md).toContain(`${Math.round(FLEX_PERSONAL_RATE * 100)}%`);

    // Every divisor table entry (40..70) is present
    for (const [age, months] of Object.entries(DIVISOR_MONTHS_TABLE)) {
      expect(md).toContain(`${age} 岁 | ${months}`);
    }

    // Zero user personal data leaked when includeUserCase is false
    expect(md).not.toContain('当前测算案例');
    expect(md).not.toContain('1988 年 11 月');
    expect(md).not.toContain('234,567');
    expect(md).not.toContain('19,876');
  });

  it('appends user calculation case and comparison when includeUserCase is true', () => {
    const report = calculatePensionReport(DEFAULT_CALCULATOR_INPUT);

    const md = buildRuleVerificationMarkdown({
      includeUserCase: true,
      input: DEFAULT_CALCULATOR_INPUT,
      report,
      exportDate: fixedDate,
    });

    expect(md).toContain('## 六、当前测算案例（供交叉复算）');
    expect(md).toContain('交叉复算');
    expect(md).toContain('1990 年 6 月');
    expect(md).toContain('15,000');
    expect(md).toContain('对比全程留企方案');
  });

  it('omits flexible comparison line in user case when flex transition is disabled', () => {
    const enterpriseOnlyInput = {
      ...DEFAULT_CALCULATOR_INPUT,
      enableFlexTransition: false,
    };
    const report = calculatePensionReport(enterpriseOnlyInput);

    const md = buildRuleVerificationMarkdown({
      includeUserCase: true,
      input: enterpriseOnlyInput,
      report,
      exportDate: fixedDate,
    });

    expect(md).toContain('## 六、当前测算案例（供交叉复算）');
    expect(md).toContain('未开启（全程保持企业职工参保）');
    expect(md).not.toContain('对比全程留企方案');
  });
});
