import { Info, ShieldCheck } from 'lucide-react';

interface PolicyDisclaimerProps {
  onOpenRuleVerify?: () => void;
}

export function PolicyDisclaimer({ onOpenRuleVerify }: PolicyDisclaimerProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600 shadow-xs">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Info className="h-4 w-4 text-blue-600" />
          <span>测算口径与免责说明</span>
        </div>
        {onOpenRuleVerify && (
          <button
            type="button"
            onClick={onOpenRuleVerify}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>用 AI 校验规则</span>
          </button>
        )}
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>适用范围：</strong>
          仅适用于 1993 年及以后参保的<strong>上海市企业职工</strong>（含中途转为上海灵活就业参保人员），未包含 1992 年底前参加工作人员的过渡性养老金（视同缴费年限），亦不含城乡居民养老保险与机关事业单位养老保险。
        </li>
        <li>
          <strong>计发公式：</strong>
          基础养老金 = 退休当年计发基数 × (1 + 平均缴费指数) ÷ 2 × 累计缴费年限 × 1%；个人账户养老金 = 退休时个人账户本息余额 ÷ 计发月数。企业职工与灵活就业均按缴费基数的 8% 计入个人账户。
        </li>
        <li>
          <strong>企业阶段基数假设：</strong>
          为减少参数输入负担，未转灵活就业前的企业阶段默认缴费基数随上海社平工资同步增长（即保持当前企业缴费指数稳定）。
        </li>
        <li>
          <strong>参考性质：</strong>
          未来社平工资涨幅、个人账户记账利率及后续政策调整均存在不确定性，本工具结果仅供个人财务规划参考，最终退休待遇以<strong>上海市人力资源和社会保障局</strong>核定为准。
        </li>
      </ul>
    </section>
  );
}
