import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, ShieldCheck, X } from 'lucide-react';
import type { CalculatorInput, PensionCalculationReport } from '../domain/types';
import {
  buildRuleVerificationMarkdown,
  getRuleVerificationFilename,
} from '../utils/ruleVerificationExport';

interface RuleVerifyModalProps {
  open: boolean;
  onClose: () => void;
  input: CalculatorInput;
  report: PensionCalculationReport;
}

export function RuleVerifyModal({
  open,
  onClose,
  input,
  report,
}: RuleVerifyModalProps) {
  const [includeUserCase, setIncludeUserCase] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleClose = useCallback(() => {
    setIncludeUserCase(false);
    setCopied(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, handleClose]);

  const markdown = useMemo(
    () =>
      buildRuleVerificationMarkdown({
        includeUserCase,
        input,
        report,
      }),
    [includeUserCase, input, report],
  );

  if (!open) {
    return null;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getRuleVerificationFilename();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rule-verify-modal-title"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 id="rule-verify-modal-title" className="text-sm font-semibold text-slate-900">
                用其他 AI Agent 校验计算规则
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                复制或下载下方 Markdown，粘贴给具备联网能力的 AI Agent，核验本系统规则是否最新、准确
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="关闭"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Privacy Option Bar */}
        <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 select-none">
            <input
              type="checkbox"
              checked={includeUserCase}
              onChange={(e) => setIncludeUserCase(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>附带我当前的参数与测算结果（便于 AI 顺便复算）</span>
          </label>
          {includeUserCase ? (
            <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                隐私提示：导出内容将包含你的出生年月、缴费基数、个人账户余额与测算结果。发送给外部第三方 AI 平台前请确认可接受其隐私政策。
              </span>
            </div>
          ) : (
            <p className="mt-1 pl-6 text-[11px] text-slate-500">
              当前仅导出系统计算规则与政策常量，不包含任何个人输入数据。
            </p>
          )}
        </div>

        {/* Markdown Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4">
          <pre className="rounded-xl border border-slate-200 bg-white p-4 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words text-slate-700 select-text">
            {markdown}
          </pre>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 bg-white p-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>已复制 Prompt</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>一键复制 Prompt</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            <span>下载 .md 文件</span>
          </button>
        </div>
      </div>
    </div>
  );
}
