import { AlertTriangle, CheckCircle2, Share2, Wallet } from 'lucide-react';
import type { PensionScenarioResult } from '../domain/types';
import { formatAge, formatCny, formatWanCny, formatYears } from '../utils/format';

interface ResultSummaryProps {
  result: PensionScenarioResult;
  wageGrowthRate: number;
  enableFlexTransition: boolean;
  onOpenShare: () => void;
}

export function ResultSummary({
  result,
  wageGrowthRate,
  enableFlexTransition,
  onOpenShare,
}: ResultSummaryProps) {
  const basicRatio =
    result.totalMonthlyPension > 0
      ? (result.basicPension / result.totalMonthlyPension) * 100
      : 50;
  const personalRatio = 100 - basicRatio;

  return (
    <section
      id="result-section"
      className="scroll-mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">
            退休时预计月养老金
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            预计退休：{result.effectiveRetireYear} 年 {result.effectiveRetireMonth} 月（
            {formatAge(
              result.effectiveRetireAgeWholeYears,
              result.effectiveRetireAgeRemainingMonths,
            )}
            ）
          </span>
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>生成分享图</span>
          </button>
        </div>
      </div>

      {/* Eligibility warning or pass badge */}
      {!result.isEligible ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">缴费年限未达到最低领取要求</p>
            <p className="mt-0.5 text-xs text-amber-800">
              按 {result.effectiveRetireYear} 年退休政策，最低需累计缴费{' '}
              <strong>{formatYears(result.minContributionYears)}</strong>；当前方案预计累计{' '}
              <strong>{formatYears(result.totalContributionYears)}</strong>，还差{' '}
              <strong>{formatYears(result.shortfallYears)}</strong>
              （届时需延迟退休补缴或转为城乡居民养老保险，以下金额仅供参考）。
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            满足 {result.effectiveRetireYear} 年最低缴费年限要求（需{' '}
            {formatYears(result.minContributionYears)}，预计累计{' '}
            <strong>{formatYears(result.totalContributionYears)}</strong>）
          </span>
        </div>
      )}

      {/* Primary Hero Number */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white">
          <div className="text-xs font-medium text-blue-100">
            退休当年名义月养老金（税前）
          </div>
          <div className="mt-1.5 text-3xl font-bold tracking-tight">
            {formatCny(result.totalMonthlyPension, 0)}
            <span className="ml-1 text-sm font-normal text-blue-100">/ 月</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/20 pt-2.5 text-xs text-blue-100">
            <span>基础 {formatCny(result.basicPension, 0)}</span>
            <span>个人账户 {formatCny(result.personalAccountPension, 0)}</span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              折合当前购买力参考（按社平涨幅 {(wageGrowthRate * 100).toFixed(1)}% 折现）
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">
              {formatCny(result.presentValueMonthlyPension, 0)}
              <span className="ml-1 text-sm font-normal text-slate-500">/ 月</span>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            便于以今天的物价与工资水平直观感受退休后的生活替代率。
          </p>
        </div>
      </div>

      {/* Stacked Breakdown Bar */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
          <span>
            基础养老金：<strong>{formatCny(result.basicPension, 0)}</strong>（
            {basicRatio.toFixed(1)}%）
          </span>
          <span>
            个人账户养老金：<strong>{formatCny(result.personalAccountPension, 0)}</strong>（
            {personalRatio.toFixed(1)}%）
          </span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-blue-600 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, basicRatio))}%` }}
          />
          <div
            className="bg-emerald-500 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, personalRatio))}%` }}
          />
        </div>
      </div>

      {/* Intermediate Metrics Grid */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">累计缴费年限</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {formatYears(result.totalContributionYears)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            已缴 {formatYears(result.pastContributionYears)}
            {enableFlexTransition
              ? ` · 企 ${formatYears(result.futureEnterpriseYears)} · 灵 ${formatYears(result.futureFlexYears)}`
              : ` · 未来 ${formatYears(result.futureEnterpriseYears)}`}
          </div>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">全生涯平均缴费指数</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {result.averageContributionIndex.toFixed(3)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">范围 0.600 – 3.000</div>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">退休时个人账户总额</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {formatWanCny(result.finalAccountBalance)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            计发月数 {result.divisorMonths} 个月
          </div>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">预计退休当年计发基数</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {formatCny(result.retirementCalcBase, 0)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {result.effectiveRetireYear} 年预估值
          </div>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">未来个人累计自费</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {formatWanCny(result.totalFutureOutOfPocket)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {enableFlexTransition
              ? `企业8% ${formatWanCny(result.futureEnterpriseOutOfPocket)} + 灵活20% ${formatWanCny(result.futureFlexOutOfPocket)}`
              : '按企业个人 8% 测算'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">未来自费回本周期</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {result.paybackYears !== null ? `${result.paybackYears.toFixed(1)} 年` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">未来自费总额 ÷ 年养老金</div>
        </div>
      </div>
    </section>
  );
}
