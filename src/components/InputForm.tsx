import { useState } from 'react';
import { ChevronDown, ChevronUp, Info, SlidersHorizontal } from 'lucide-react';
import {
  EMPLOYEE_CATEGORY_LABELS,
  MAX_CONTRIBUTION_INDEX,
  MIN_CONTRIBUTION_INDEX,
} from '../domain/constants';
import type { CalculatorInput, EmployeeCategory, PensionScenarioResult } from '../domain/types';
import { formatAge, formatCny } from '../utils/format';

interface InputFormProps {
  input: CalculatorInput;
  primaryResult: PensionScenarioResult;
  onUpdate: <K extends keyof CalculatorInput>(key: K, value: CalculatorInput[K]) => void;
}

const FLEX_TIER_PRESETS = [
  { label: '60%（最低档）', value: 0.6 },
  { label: '100%（社平）', value: 1.0 },
  { label: '200%', value: 2.0 },
  { label: '300%（封顶）', value: 3.0 },
];

export function InputForm({ input, primaryResult, onUpdate }: InputFormProps) {
  const [showMacro, setShowMacro] = useState(false);

  const minCurrentBase = Math.round(input.currentShanghaiBase * MIN_CONTRIBUTION_INDEX);
  const maxCurrentBase = Math.round(input.currentShanghaiBase * MAX_CONTRIBUTION_INDEX);
  const currentFlexMonthlyCost = Math.round(
    input.currentShanghaiBase * input.flexContributionTier * 0.2,
  );

  const handleNumberChange = (
    key: keyof CalculatorInput,
    raw: string,
    fallback = 0,
  ) => {
    const num = Number(raw);
    if (!Number.isNaN(num)) {
      onUpdate(key, num as never);
    } else if (raw === '') {
      onUpdate(key, fallback as never);
    }
  };

  return (
    <div className="space-y-5">
      {/* Section 1: Personal & Retirement Policy */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">1. 基本信息与退休年龄</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="birthYear"
              className="block text-xs font-medium text-slate-600"
            >
              出生年份
            </label>
            <input
              id="birthYear"
              type="number"
              inputMode="numeric"
              min={1950}
              max={2010}
              value={input.birthYear}
              onChange={(e) => handleNumberChange('birthYear', e.target.value, 1990)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="birthMonth"
              className="block text-xs font-medium text-slate-600"
            >
              出生月份
            </label>
            <select
              id="birthMonth"
              value={input.birthMonth}
              onChange={(e) => onUpdate('birthMonth', Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none sm:text-sm"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={m}>
                  {m} 月
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <label
            htmlFor="category"
            className="block text-xs font-medium text-slate-600"
          >
            参保人员类别（用于 2025 渐进式延迟退休测算）
          </label>
          <select
            id="category"
            value={input.category}
            onChange={(e) => onUpdate('category', e.target.value as EmployeeCategory)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none sm:text-sm"
          >
            {(Object.keys(EMPLOYEE_CATEGORY_LABELS) as EmployeeCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {EMPLOYEE_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-slate-500">
            按新政推算法定退休：
            <strong className="text-slate-700">
              {primaryResult.statutory.retireYear} 年 {primaryResult.statutory.retireMonth} 月
            </strong>
            （
            {formatAge(
              primaryResult.statutory.retireAgeWholeYears,
              primaryResult.statutory.retireAgeRemainingMonths,
            )}
            ，延迟 {primaryResult.statutory.delayMonths} 个月）
          </p>
        </div>

        {/* Manual Retirement Age Override */}
        <div className="mt-3.5 rounded-lg border border-slate-100 bg-slate-50 p-3">
          <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-slate-700">
            <span>手动覆盖退休年龄（如弹性提前/延迟退休）</span>
            <input
              type="checkbox"
              checked={input.useCustomRetirementAge}
              onChange={(e) => onUpdate('useCustomRetirementAge', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
          {input.useCustomRetirementAge && (
            <div className="mt-2.5 flex items-center gap-3">
              <input
                type="number"
                min={40}
                max={70}
                step={0.5}
                value={input.customRetirementAgeYears}
                onChange={(e) =>
                  handleNumberChange('customRetirementAgeYears', e.target.value, 60)
                }
                className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <span className="text-xs text-slate-500">
                岁（计发月数：{primaryResult.divisorMonths} 个月）
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Current Accumulated State */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">2. 当前已有积累（随申办可查）</h2>
          <span className="text-[11px] text-slate-500">刚工作可填 0</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="pastContributionMonths"
              className="block text-xs font-medium text-slate-600"
            >
              累计缴费月数（月）
            </label>
            <input
              id="pastContributionMonths"
              type="number"
              inputMode="numeric"
              min={0}
              max={600}
              step={1}
              value={input.pastContributionMonths}
              onChange={(e) =>
                handleNumberChange('pastContributionMonths', e.target.value, 0)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none sm:text-sm"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              折合 {Math.floor(Math.max(0, input.pastContributionMonths) / 12)} 年{' '}
              {Math.max(0, Math.round(input.pastContributionMonths)) % 12} 个月
            </p>
          </div>

          <div>
            <label
              htmlFor="currentAccountBalance"
              className="block text-xs font-medium text-slate-600"
            >
              养老金本息总额（元）
            </label>
            <input
              id="currentAccountBalance"
              type="number"
              inputMode="decimal"
              min={0}
              step={1000}
              value={input.currentAccountBalance}
              onChange={(e) =>
                handleNumberChange('currentAccountBalance', e.target.value, 0)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none sm:text-sm"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              对应随申办「养老保险个人账户」本息总额
            </p>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="pastAvgIndex"
              className="block text-xs font-medium text-slate-600"
            >
              历史平均缴费指数（选填，默认 1.0）
            </label>
            <span className="text-xs font-semibold text-blue-600">
              {input.pastAvgIndex.toFixed(2)}
            </span>
          </div>
          <input
            id="pastAvgIndex"
            type="range"
            min={0.6}
            max={3.0}
            step={0.05}
            value={input.pastAvgIndex}
            onChange={(e) => onUpdate('pastAvgIndex', Number(e.target.value))}
            className="mt-1.5 w-full accent-blue-600"
          />
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>0.6（最低档）</span>
            <span>1.0（社平）</span>
            <span>2.0</span>
            <span>3.0（封顶）</span>
          </div>
        </div>
      </section>

      {/* Section 3: Future Enterprise Phase */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">3. 企业职工缴费阶段</h2>
        <div className="mt-3">
          <label
            htmlFor="enterpriseMonthlyBase"
            className="block text-xs font-medium text-slate-600"
          >
            当前企业月缴费基数（元/月）
          </label>
          <input
            id="enterpriseMonthlyBase"
            type="number"
            inputMode="decimal"
            min={0}
            step={500}
            value={input.enterpriseMonthlyBase}
            onChange={(e) =>
              handleNumberChange('enterpriseMonthlyBase', e.target.value, minCurrentBase)
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none sm:text-sm"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500">
            <span>
              上海上下限：{formatCny(minCurrentBase)} – {formatCny(maxCurrentBase)}
            </span>
            <span>
              折算指数：
              <strong className="text-slate-700">
                {primaryResult.effectiveEnterpriseIndex.toFixed(2)}
              </strong>
            </span>
          </div>
          {primaryResult.enterpriseBaseClampStatus === 'below_min' && (
            <p className="mt-1.5 rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
              输入基数低于上海 60% 下限，已自动按 {formatCny(minCurrentBase)}（指数 0.60）测算。
            </p>
          )}
          {primaryResult.enterpriseBaseClampStatus === 'above_max' && (
            <p className="mt-1.5 rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
              输入基数高于上海 300% 上限，已自动按 {formatCny(maxCurrentBase)}（指数 3.00）封顶测算。
            </p>
          )}
        </div>
      </section>

      {/* Section 4: Flexible Employment Transition */}
      <section className="rounded-xl border border-indigo-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">4. 转为灵活就业规划</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              模拟某一年离开企业后，以灵活就业身份继续缴纳上海职工养老保险
            </p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={input.enableFlexTransition}
              onChange={(e) => onUpdate('enableFlexTransition', e.target.checked)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-200 peer-checked:bg-indigo-600 peer-focus:ring-2 peer-focus:ring-indigo-500/30 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5" />
          </label>
        </div>

        {input.enableFlexTransition && (
          <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
            {/* Female-50 -> Flex 55->58 policy notice */}
            {input.category === 'female_50' && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div className="space-y-1.5">
                    <p className="font-semibold">女性生产岗转灵活就业退休年龄提示</p>
                    <p className="leading-relaxed text-indigo-800">
                      按上海现行口径，原 50 岁女工人转为灵活就业后，法定退休年龄通常按原 55 岁轨道（新政 55→58 岁）执行。
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-2 pt-0.5 font-medium">
                      <input
                        type="checkbox"
                        checked={input.applyFlexFemale55Track}
                        onChange={(e) =>
                          onUpdate('applyFlexFemale55Track', e.target.checked)
                        }
                        className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>按灵活就业 55→58 岁轨道计算退休年龄</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="flexTransitionYear"
                className="block text-xs font-medium text-slate-600"
              >
                计划转为灵活就业的年份
              </label>
              <input
                id="flexTransitionYear"
                type="number"
                inputMode="numeric"
                min={input.currentYear}
                max={2080}
                value={input.flexTransitionYear}
                onChange={(e) =>
                  handleNumberChange('flexTransitionYear', e.target.value, input.currentYear)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:text-sm"
              />
              <p className="mt-1 text-xs text-slate-500">
                填 {input.currentYear} 年表示今年即转灵活就业；转换年前仍按企业职工测算。
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="flexContributionTier"
                  className="block text-xs font-medium text-slate-600"
                >
                  灵活就业缴费档位（社平工资比例）
                </label>
                <span className="text-xs font-semibold text-indigo-600">
                  {Math.round(input.flexContributionTier * 100)}%（当前口径约{' '}
                  {formatCny(currentFlexMonthlyCost)}/月）
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {FLEX_TIER_PRESETS.map((preset) => {
                  const active = Math.abs(input.flexContributionTier - preset.value) < 1e-4;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onUpdate('flexContributionTier', preset.value)}
                      className={`min-h-10 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <input
                id="flexContributionTier"
                type="range"
                min={0.6}
                max={3.0}
                step={0.05}
                value={input.flexContributionTier}
                onChange={(e) => onUpdate('flexContributionTier', Number(e.target.value))}
                className="mt-2.5 w-full accent-indigo-600"
              />
            </div>
          </div>
        )}
      </section>

      {/* Section 5: Collapsible Macro Assumptions */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setShowMacro((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <span>高级宏观假设（计发基数 / 社平涨幅 / 记账利率）</span>
          </span>
          {showMacro ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showMacro && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 p-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="currentShanghaiBase"
                className="block text-xs font-medium text-slate-600"
              >
                当年计发基数（元/月）
              </label>
              <input
                id="currentShanghaiBase"
                type="number"
                min={1000}
                step={100}
                value={input.currentShanghaiBase}
                onChange={(e) =>
                  handleNumberChange('currentShanghaiBase', e.target.value, 12577)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="wageGrowthRate"
                className="block text-xs font-medium text-slate-600"
              >
                社平工资年涨幅（%）
              </label>
              <input
                id="wageGrowthRate"
                type="number"
                min={0}
                max={15}
                step={0.5}
                value={Number((input.wageGrowthRate * 100).toFixed(2))}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  if (!Number.isNaN(pct)) {
                    onUpdate('wageGrowthRate', pct / 100);
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="accountInterestRate"
                className="block text-xs font-medium text-slate-600"
              >
                个人账户记账利率（%）
              </label>
              <input
                id="accountInterestRate"
                type="number"
                min={0}
                max={15}
                step={0.5}
                value={Number((input.accountInterestRate * 100).toFixed(2))}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  if (!Number.isNaN(pct)) {
                    onUpdate('accountInterestRate', pct / 100);
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
