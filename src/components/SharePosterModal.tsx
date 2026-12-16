import { useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2, Share2, X } from 'lucide-react';
import type { CalculatorInput, PensionCalculationReport } from '../domain/types';
import {
  buildShareSummaryText,
  generateSharePosterDataUrl,
  getShareSiteUrl,
} from '../utils/sharePoster';

interface SharePosterModalProps {
  open: boolean;
  onClose: () => void;
  input: CalculatorInput;
  report: PensionCalculationReport;
}

export function SharePosterModal({
  open,
  onClose,
  input,
  report,
}: SharePosterModalProps) {
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const siteUrl = getShareSiteUrl();

  useEffect(() => {
    if (!open) {
      return;
    }
    let cancelled = false;
    setPosterUrl(null);
    setError(null);

    generateSharePosterDataUrl(input, report, siteUrl)
      .then((url) => {
        if (!cancelled) {
          setPosterUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('生成分享图片失败，请稍后重试。');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, input, report, siteUrl]);

  if (!open) {
    return null;
  }

  const handleDownload = () => {
    if (!posterUrl) {
      return;
    }
    const a = document.createElement('a');
    a.href = posterUrl;
    a.download = `上海养老金测算_${report.primary.effectiveRetireYear}年退休.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleNativeShare = async () => {
    if (!posterUrl || typeof navigator === 'undefined' || !navigator.share) {
      handleDownload();
      return;
    }
    try {
      const res = await fetch(posterUrl);
      const blob = await res.blob();
      const file = new File([blob], 'shanghai-pension-result.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: '上海企业职工养老金测算结果',
          text: buildShareSummaryText(input, report, siteUrl),
          files: [file],
        });
        return;
      }
      await navigator.share({
        title: '上海企业职工养老金测算结果',
        text: buildShareSummaryText(input, report, siteUrl),
        url: siteUrl,
      });
    } catch {
      // User cancelled native share or unsupported; fall back silently
    }
  };

  const handleCopyText = async () => {
    const summary = buildShareSummaryText(input, report, siteUrl);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea copy
      const textarea = document.createElement('textarea');
      textarea.value = summary;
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

  const supportsWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">保存测算结果卡片</h3>
            <p className="text-[11px] text-slate-500">
              手机端可长按下方图片直接保存或转发微信好友
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Poster Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4">
          {error ? (
            <div className="rounded-lg bg-rose-50 p-4 text-center text-xs text-rose-700">
              {error}
            </div>
          ) : !posterUrl ? (
            <div className="flex h-80 flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              <span>正在生成含二维码的测算海报…</span>
            </div>
          ) : (
            <img
              src={posterUrl}
              alt="上海企业职工养老金测算结果海报"
              className="mx-auto w-full max-w-[360px] rounded-xl shadow-md select-auto"
            />
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 bg-white p-4">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!posterUrl}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>保存图片</span>
          </button>

          {supportsWebShare ? (
            <button
              type="button"
              onClick={handleNativeShare}
              disabled={!posterUrl}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" />
              <span>系统分享</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-700">已复制文案</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>复制文案</span>
                </>
              )}
            </button>
          )}

          {supportsWebShare && (
            <button
              type="button"
              onClick={handleCopyText}
              className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">已复制测算文案与链接</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>复制纯文字测算摘要与链接</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
