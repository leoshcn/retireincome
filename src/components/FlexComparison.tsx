import { ArrowRightLeft, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  FlexComparisonSummary,
  PensionScenarioResult,
  TierComparisonRow,
} from '../domain/types';
import { formatCny, formatPercent, formatWanCny } from '../utils/format';

interface FlexComparisonProps {
  primary: PensionScenarioResult;
  comparison: FlexComparisonSummary;
  tierComparisons: TierComparisonRow[];
  flexTransitionYear: number;
  onSelectTier: (tier: number) => void;
}

export function FlexComparison({
  primary,
  comparison,
  tierComparisons,
  flexTransitionYear,
  onSelectTier,
}: FlexComparisonProps) {
  const isHigher = comparison.monthlyPensionDelta >= 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            转灵活就业专项对比（{flexTransitionYear} 年起）
          </h2>
        </div>
        <span className="text-xs text-slate-500">基准：一直留在企业按原基数参保</span>
      </div>

      {primary.flexTransitionAfterRetirement && (
        <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
          当前设置的转换年份（{flexTransitionYear} 年）不早于预计退休年份（
          {primary.effectiveRetireYear} 年），灵活就业阶段未实际生效。
        </div>
      )}

      {/* Side-by-side comparison cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
          <div className="text-xs text-slate-500">一直留在企业（参考基准）</div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {formatCny(comparison.stayInEnterprise.totalMonthlyPension, 0)}
            <span className="ml-0.5 text-xs font-normal text-slate-500">/ 月</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            未来自费 {formatWanCny(comparison.stayInEnterprise.totalFutureOutOfPocket)}
          </div>
        </div>

        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3.5">
          <div className="text-xs text-indigo-700">当前灵活就业方案</div>
          <div className="mt-1 text-lg font-bold text-indigo-950">
            {formatCny(primary.totalMonthlyPension, 0)}
            <span className="ml-0.5 text-xs font-normal text-indigo-700">/ 月</span>
          </div>
          <div className="mt-1 text-[11px] text-indigo-700">
            未来自费 {formatWanCny(primary.totalFutureOutOfPocket)}
          </div>
        </div>

        <div
          className={`rounded-lg border p-3.5 ${
            isHigher
              ? 'border-emerald-200 bg-emerald-50/60'
              : 'border-rose-200 bg-rose-50/60'
          }`}
        >
          <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
            {isHigher ? (
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-rose-600" />
            )}
            <span>月养老金差额</span>
          </div>
          <div
            className={`mt-1 text-lg font-bold ${
              isHigher ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {isHigher ? '+' : ''}
            {formatCny(comparison.monthlyPensionDelta, 0)}
            <span className="ml-1 text-xs font-medium">
              ({isHigher ? '+' : ''}
              {formatPercent(comparison.monthlyPensionDeltaPercent)})
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-600">
            未来自费差额：{comparison.futureOutOfPocketDelta >= 0 ? '+' : ''}
            {formatWanCny(comparison.futureOutOfPocketDelta)}
          </div>
        </div>
      </div>

      {/* Tier sensitivity table */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
            灵活就业不同缴费档位对比（点击行可快速切换）
          </h3>
          <span className="text-[11px] text-slate-500">按个人承担 20% 比例测算</span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2.5 font-medium">缴费档位</th>
                <th className="px-3 py-2.5 font-medium">当前口径月缴</th>
                <th className="px-3 py-2.5 font-medium">预计月养老金</th>
                <th className="px-3 py-2.5 font-medium">折合现值</th>
                <th className="px-3 py-2.5 font-medium">未来总自费</th>
                <th className="px-3 py-2.5 font-medium">回本年数</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tierComparisons.map((row) => (
                <tr
                  key={row.tier}
                  onClick={() => onSelectTier(row.tier)}
                  className={`cursor-pointer transition-colors ${
                    row.isSelected
                      ? 'bg-indigo-50/80 font-semibold text-indigo-950'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span>{Math.round(row.tier * 100)}%</span>
                    {row.isSelected && (
                      <span className="ml-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                        当前
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {formatCny(row.currentMonthlyFlexPayment, 0)}/月
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {formatCny(row.totalMonthlyPension, 0)}/月
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {formatCny(row.presentValueMonthlyPension, 0)}/月
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {formatWanCny(row.totalFutureOutOfPocket)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {row.paybackYears !== null ? `${row.paybackYears.toFixed(1)} 年` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
