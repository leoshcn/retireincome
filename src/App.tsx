import { useMemo, useState } from 'react';
import { Calculator, ChevronDown, RotateCcw, Share2, ShieldCheck } from 'lucide-react';
import { FlexComparison } from './components/FlexComparison';
import { InputForm } from './components/InputForm';
import { PolicyDisclaimer } from './components/PolicyDisclaimer';
import { ResultSummary } from './components/ResultSummary';
import { RuleVerifyModal } from './components/RuleVerifyModal';
import { SharePosterModal } from './components/SharePosterModal';
import { calculatePensionReport } from './domain/pensionEngine';
import { usePersistedCalculator } from './hooks/usePersistedCalculator';
import { formatCny } from './utils/format';

export function App() {
  const { input, updateField, resetToDefaults } = usePersistedCalculator();
  const [shareOpen, setShareOpen] = useState(false);
  const [ruleVerifyOpen, setRuleVerifyOpen] = useState(false);

  const report = useMemo(() => calculatePensionReport(input), [input]);

  const scrollToResult = () => {
    const el = document.getElementById('result-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 lg:pb-12">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs sm:h-10 sm:w-10">
              <Calculator className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                上海企业职工养老金计算器
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                2025 渐进式延迟退休口径 · 支持中途转灵活就业对比测算 · 数据仅存本地浏览器
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setRuleVerifyOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 sm:px-3"
              title="导出计算规则供外部 AI Agent 校验"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>AI 校验</span>
            </button>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>分享海报</span>
            </button>

            <button
              type="button"
              onClick={resetToDefaults}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 sm:px-3"
              title="恢复默认参数"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">恢复默认</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto mt-4 max-w-6xl px-3.5 sm:mt-6 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Form Inputs */}
          <div className="lg:col-span-5">
            <InputForm
              input={input}
              primaryResult={report.primary}
              onUpdate={updateField}
            />
          </div>

          {/* Right Column: Live Results & Comparisons */}
          <div className="space-y-5 lg:col-span-7 lg:space-y-6">
            <ResultSummary
              result={report.primary}
              wageGrowthRate={input.wageGrowthRate}
              enableFlexTransition={input.enableFlexTransition}
              onOpenShare={() => setShareOpen(true)}
            />

            {report.comparison && (
              <FlexComparison
                primary={report.primary}
                comparison={report.comparison}
                tierComparisons={report.tierComparisons}
                flexTransitionYear={input.flexTransitionYear}
                onSelectTier={(tier) => updateField('flexContributionTier', tier)}
              />
            )}

            <PolicyDisclaimer onOpenRuleVerify={() => setRuleVerifyOpen(true)} />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Result & Share Bar */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={scrollToResult}
            className="min-w-0 text-left"
          >
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <span>预计月领（{report.primary.effectiveRetireYear}年退休）</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-blue-600">
                {formatCny(report.primary.totalMonthlyPension, 0)}
              </span>
              <span className="text-[11px] text-slate-500">
                现值 {formatCny(report.primary.presentValueMonthlyPension, 0)}
              </span>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={scrollToResult}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 active:bg-slate-100"
            >
              看明细
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs active:bg-blue-700"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>保存图片</span>
            </button>
          </div>
        </div>
      </div>

      {/* Share Poster Modal with QR Code */}
      <SharePosterModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        input={input}
        report={report}
      />

      {/* Rule Verification Export Modal for External AI Agents */}
      <RuleVerifyModal
        open={ruleVerifyOpen}
        onClose={() => setRuleVerifyOpen(false)}
        input={input}
        report={report}
      />
    </div>
  );
}

export default App;
