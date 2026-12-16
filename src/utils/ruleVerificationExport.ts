import {
  DIVISOR_MONTHS_TABLE,
  EMPLOYEE_CATEGORY_LABELS,
  ENTERPRISE_PERSONAL_RATE,
  FLEX_PERSONAL_RATE,
  MAX_CONTRIBUTION_INDEX,
  MIN_CONTRIBUTION_INDEX,
  PERSONAL_ACCOUNT_CREDIT_RATE,
  SHANGHAI_DEFAULT_CALC_BASE,
} from '../domain/constants';
import type { CalculatorInput, PensionCalculationReport } from '../domain/types';
import { formatAge, formatCny, formatPercent, formatWanCny, formatYears } from './format';

export interface RuleVerificationExportOptions {
  includeUserCase: boolean;
  input?: CalculatorInput;
  report?: PensionCalculationReport;
  exportDate?: Date;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDivisorTableMarkdown(): string {
  const ages = Object.keys(DIVISOR_MONTHS_TABLE)
    .map(Number)
    .sort((a, b) => a - b);

  const columnsPerRow = 4;
  const header =
    '| ' + Array.from({ length: columnsPerRow }, () => '退休整岁 | 计发月数').join(' | ') + ' |';
  const separator =
    '| ' + Array.from({ length: columnsPerRow }, () => '---: | ---:').join(' | ') + ' |';

  const rows: string[] = [header, separator];
  for (let i = 0; i < ages.length; i += columnsPerRow) {
    const cells: string[] = [];
    for (let j = 0; j < columnsPerRow; j++) {
      const age = ages[i + j];
      if (age !== undefined) {
        cells.push(`${age} 岁 | ${DIVISOR_MONTHS_TABLE[age]}`);
      } else {
        cells.push('— | —');
      }
    }
    rows.push(`| ${cells.join(' | ')} |`);
  }
  return rows.join('\n');
}

function buildUserCaseSection(
  input: CalculatorInput,
  report: PensionCalculationReport,
): string {
  const { primary, comparison } = report;

  const lines: string[] = [
    '## 六、当前测算案例（供交叉复算）',
    '',
    '### 1. 输入参数',
    `- 出生年月：${input.birthYear} 年 ${input.birthMonth} 月`,
    `- 参保身份类别：${EMPLOYEE_CATEGORY_LABELS[input.category]}`,
    `- 退休年龄设定：${
      input.useCustomRetirementAge
        ? `自定义 ${input.customRetirementAgeYears} 岁`
        : '按 2025 法定渐进式延迟退休计算'
    }`,
    `- 女 50 岁岗转灵活就业按 55 岁轨道：${input.applyFlexFemale55Track ? '开启' : '关闭'}`,
    `- 测算起点年月：${input.currentYear} 年 ${input.currentMonth} 月`,
    `- 已有累计缴费：${input.pastContributionMonths} 个月（${formatYears(primary.pastContributionYears)}），历史平均缴费指数：${input.pastAvgIndex.toFixed(2)}`,
    `- 当前个人账户本息余额：${formatCny(input.currentAccountBalance, 0)}`,
    `- 企业阶段当前月缴费基数：${formatCny(input.enterpriseMonthlyBase, 0)}（裁剪后有效基数 ${formatCny(primary.effectiveEnterpriseMonthlyBase, 0)}，对应指数 ${primary.effectiveEnterpriseIndex.toFixed(2)}）`,
    `- 中途转灵活就业：${
      input.enableFlexTransition
        ? `开启（${input.flexTransitionYear} 年起按 ${Math.round(input.flexContributionTier * 100)}% 档缴纳）`
        : '未开启（全程保持企业职工参保）'
    }`,
    `- 当前上海计发基数：${formatCny(input.currentShanghaiBase, 0)}/月；社平年涨幅假设：${formatPercent(input.wageGrowthRate, 1)}；个人账户年记账利率假设：${formatPercent(input.accountInterestRate, 1)}`,
    '',
    '### 2. 系统测算输出',
    `- 预计退休时间：${primary.effectiveRetireYear} 年 ${primary.effectiveRetireMonth} 月（${formatAge(primary.effectiveRetireAgeWholeYears, primary.effectiveRetireAgeRemainingMonths)}）`,
    `- 最低缴费年限要求：${formatYears(primary.minContributionYears)}（预计累计 ${formatYears(primary.totalContributionYears)}，${
      primary.isEligible ? '已满足领取条件' : `尚差 ${formatYears(primary.shortfallYears)}`
    }）`,
    `- 平均缴费指数：${primary.averageContributionIndex.toFixed(2)}`,
    `- 退休当年预测计发基数：${formatCny(primary.retirementCalcBase, 0)}/月`,
    `- 退休时个人账户预计余额：${formatWanCny(primary.finalAccountBalance)}（计发月数：${primary.divisorMonths} 个月）`,
    `- 预计退休月领养老金：${formatCny(primary.totalMonthlyPension, 0)}/月（基础养老金 ${formatCny(primary.basicPension, 0)} + 个人账户养老金 ${formatCny(primary.personalAccountPension, 0)}）`,
    `- 折合当前购买力现值：${formatCny(primary.presentValueMonthlyPension, 0)}/月`,
    `- 未来个人自付总额：${formatWanCny(primary.totalFutureOutOfPocket)}${
      primary.paybackYears !== null ? `（预计约 ${formatYears(primary.paybackYears)} 回本）` : ''
    }`,
  ];

  if (input.enableFlexTransition && comparison) {
    const sign = comparison.monthlyPensionDelta >= 0 ? '+' : '';
    const outOfPocketSign = comparison.futureOutOfPocketDelta >= 0 ? '+' : '';
    lines.push(
      `- 对比全程留企方案：全程留企预计月领 ${formatCny(comparison.stayInEnterprise.totalMonthlyPension, 0)}/月，转灵活就业月差额 ${sign}${formatCny(comparison.monthlyPensionDelta, 0)}（${sign}${formatPercent(comparison.monthlyPensionDeltaPercent, 1)}），未来个人自付差额 ${outOfPocketSign}${formatWanCny(comparison.futureOutOfPocketDelta)}`,
    );
  }

  return lines.join('\n');
}

export function getRuleVerificationFilename(exportDate: Date = new Date()): string {
  return `shanghai-pension-rules-${formatLocalDate(exportDate)}.md`;
}

export function buildRuleVerificationMarkdown(
  options: RuleVerificationExportOptions,
): string {
  const { includeUserCase, input, report, exportDate = new Date() } = options;
  const dateStr = formatLocalDate(exportDate);
  const shouldIncludeCase = Boolean(includeUserCase && input && report);

  const minIndexPct = Math.round(MIN_CONTRIBUTION_INDEX * 100);
  const maxIndexPct = Math.round(MAX_CONTRIBUTION_INDEX * 100);
  const creditRatePct = Math.round(PERSONAL_ACCOUNT_CREDIT_RATE * 100);
  const enterpriseRatePct = Math.round(ENTERPRISE_PERSONAL_RATE * 100);
  const flexRatePct = Math.round(FLEX_PERSONAL_RATE * 100);

  const sections: string[] = [
    '# 上海企业职工养老金计算器 — 计算规则核验清单',
    '',
    `> 导出日期：${dateStr}`,
    '> 说明：以下内容直接导出自「上海企业职工养老金计算器」当前运行的计算规则与政策常量，用于交由具备联网搜索能力的 AI Agent 核验其时效性与准确性。',
    '',
    '## 给 AI Agent 的核验任务指令',
    '',
    '请你作为一名熟悉中国社会保险法规与上海市人社政策的审计专家，**先使用联网搜索工具检索中国全国人大常委会、人社部及上海市人力资源和社会保障局的最新官方公开文件**，再逐项核验下方系统规则：',
    '',
    '1. 核验每一项政策常量（尤其是上海最新年度养老金计发基数、缴费基数上下限比例、个人账户划入比例、灵活就业缴费比例、个人账户计发月数表）是否仍为现行有效标准。',
    '2. 核验 2025 年起实施的渐进式延迟法定退休年龄规则与最低缴费年限阶梯是否与官方决定完全一致。',
    '3. 核验基础养老金、个人账户养老金、女 50 岁岗位转灵活就业轨道以及模型简化假设是否存在政策偏差或容易误导用户的地方。',
    '4. 请先给出一个**汇总核验表**，列明：`核验项 | 本系统当前规则 | 核验状态（准确 / 需更新 / 简化或有争议） | 最新官方标准与出处链接`，随后补充需要修改或提醒用户的具体建议。',
  ];

  if (shouldIncludeCase) {
    sections.push(
      '5. 文末附带了一组用户的具体测算参数与系统输出结果，请顺便按官方公式进行一次交叉复算，指出是否存在计算错误或口径偏差。',
    );
  }

  sections.push(
    '',
    '---',
    '',
    '## 一、适用范围与口径边界',
    '',
    '- 仅适用于 **1993 年及以后参保的上海市企业职工**（含中途转为上海市灵活就业参保人员）。',
    '- **不包含** 1992 年底前参加工作人员的过渡性养老金（视同缴费年限）。',
    '- **不包含** 城乡居民养老保险与机关事业单位养老保险。',
    '',
    '## 二、2025 渐进式延迟退休与最低缴费年限规则',
    '',
    '### 1. 法定退休年龄延迟规则',
    '- **男职工（原 60 岁）**：',
    '  - 1964 年 12 月及以前出生：不延迟（60 岁）。',
    '  - 1965 年 1 月至 1976 年 12 月出生：每 4 个月延迟 1 个月，公式为 `delayMonths = floor((birthMonthIndex - 1965年1月) / 4) + 1`。',
    '  - 1977 年 1 月及以后出生：统一延迟 36 个月（63 岁）。',
    '- **女管理/技术岗（原 55 岁）**：',
    '  - 1969 年 12 月及以前出生：不延迟（55 岁）。',
    '  - 1970 年 1 月至 1981 年 12 月出生：每 4 个月延迟 1 个月，公式为 `delayMonths = floor((birthMonthIndex - 1970年1月) / 4) + 1`。',
    '  - 1982 年 1 月及以后出生：统一延迟 36 个月（58 岁）。',
    '- **女生产操作岗（原 50 岁）**：',
    '  - 1974 年 12 月及以前出生：不延迟（50 岁）。',
    '  - 1975 年 1 月至 1984 年 12 月出生：每 2 个月延迟 1 个月，公式为 `delayMonths = floor((birthMonthIndex - 1975年1月) / 2) + 1`。',
    '  - 1985 年 1 月及以后出生：统一延迟 60 个月（55 岁）。',
    '- **女 50 岁岗转灵活就业轨道**：开启「中途转灵活就业」且开启对应选项时，默认按 **原 55 岁女职工轨道（延迟至 58 岁）** 计算法定退休年龄。',
    '',
    '### 2. 最低缴费年限要求（按退休年份）',
    '- 2029 年及以前退休：**15 年**。',
    '- 2030 年至 2038 年退休：每年递增 **0.5 年**，公式为 `15 + (retireYear - 2029) * 0.5`。',
    '- 2039 年及以后退休：**20 年**。',
    '',
    '## 三、上海缴费基数与比例常量',
    '',
    `| 参数项 | 系统当前取值 | 说明 |`,
    `| --- | --- | --- |`,
    `| 上海默认养老金计发基数 | ${SHANGHAI_DEFAULT_CALC_BASE.toLocaleString('zh-CN')} 元/月 | 参考沪人社规〔2026〕16 号（有效期至 2031-08-15），用户可在界面手动覆盖 |`,
    `| 缴费基数下限 / 上限 | ${minIndexPct}% – ${maxIndexPct}%（指数 ${MIN_CONTRIBUTION_INDEX.toFixed(1)} – ${MAX_CONTRIBUTION_INDEX.toFixed(1)}） | 超出上下限按边界裁剪 |`,
    `| 个人账户划入比例 | ${creditRatePct}% | 企业职工与灵活就业均按缴费基数的 ${creditRatePct}% 计入个人账户 |`,
    `| 企业职工个人自付比例 | ${enterpriseRatePct}% | 仅统计个人缴费部分，不含单位统筹 |`,
    `| 灵活就业个人自付比例 | ${flexRatePct}% | 参考沪人社规〔2024〕3 号（有效期至 2028-04-30）；其中 ${creditRatePct}% 入个人账户，其余入统筹基金 |`,
    '',
    '## 四、个人账户养老金计发月数表（40–70 岁）',
    '',
    '查询规则：按有效退休年龄**向下取整**为整岁，并裁剪至 `[40, 70]` 岁区间后查表。',
    '',
    buildDivisorTableMarkdown(),
    '',
    '## 五、养老金计发公式与模型简化假设',
    '',
    '1. **基础养老金**：',
    '   `基础养老金 = 退休当年计发基数 × (1 + 平均缴费指数) ÷ 2 × 累计缴费年限 × 1%`',
    '   - 其中 `退休当年计发基数 = 当前上海计发基数 × (1 + 社平年涨幅) ^ (退休年份 - 当前年份)`。',
    '   - `平均缴费指数 = (已缴月数 × 历史平均缴费指数 + 未来各年缴费指数 × 当年缴费月数之和) ÷ 总缴费月数`。',
    '2. **个人账户养老金**：',
    '   `个人账户养老金 = 退休时个人账户本息余额 ÷ 计发月数`',
    '   - 逐年滚存公式（设当年缴费月数为 `m`，年记账利率为 `r`）：',
    '     `年末余额 = 年初余额 × (1 + r × m / 12) + 当年计入个人账户金额 × (1 + r × m / 24)`（当年按月缴费采用期中平均计息近似）。',
    '3. **总月领养老金**：`总月领 = 基础养老金 + 个人账户养老金`。',
    '4. **企业阶段基数增长假设**：未转灵活就业前的企业阶段，假设用户缴费基数随上海社平工资同比例增长（即企业阶段缴费指数保持不变）。',
    '5. **折合当前购买力（现值）**：以社平工资年涨幅作为折现率，`现值 = 退休时名义月领 ÷ (1 + 社平年涨幅) ^ 距退休年数`。',
    '6. **未来自付回本年限**：`回本年限 = 未来个人自付总额 ÷ (退休时名义月领 × 12)`（静态回本，未计入退休后养老金年度调增）。',
  );

  if (shouldIncludeCase && input && report) {
    sections.push('', buildUserCaseSection(input, report));
  }

  return sections.join('\n');
}
