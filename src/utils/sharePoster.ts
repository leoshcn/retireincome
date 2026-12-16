import QRCode from 'qrcode';
import type { CalculatorInput, PensionCalculationReport } from '../domain/types';
import { formatAge, formatCny, formatPercent, formatWanCny, formatYears } from './format';

const FONT_FAMILY =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function getShareSiteUrl(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildShareSummaryText(
  input: CalculatorInput,
  report: PensionCalculationReport,
  siteUrl: string,
): string {
  const { primary, comparison } = report;
  const lines = [
    '【上海企业职工养老金测算结果】',
    `预计退休：${primary.effectiveRetireYear}年${primary.effectiveRetireMonth}月（${formatAge(primary.effectiveRetireAgeWholeYears, primary.effectiveRetireAgeRemainingMonths)}）`,
    `退休预计月领：${formatCny(primary.totalMonthlyPension, 0)}/月（折合当前购买力约 ${formatCny(primary.presentValueMonthlyPension, 0)}/月）`,
    `构成：基础养老金 ${formatCny(primary.basicPension, 0)} + 个人账户 ${formatCny(primary.personalAccountPension, 0)}`,
    `累计缴费：${formatYears(primary.totalContributionYears)}｜平均指数：${primary.averageContributionIndex.toFixed(2)}`,
  ];

  if (input.enableFlexTransition && comparison) {
    const sign = comparison.monthlyPensionDelta >= 0 ? '+' : '';
    lines.push(
      `灵活就业规划：${input.flexTransitionYear}年起按 ${Math.round(input.flexContributionTier * 100)}% 档缴纳，较一直留企月差额 ${sign}${formatCny(comparison.monthlyPensionDelta, 0)}`,
    );
  }

  if (siteUrl) {
    lines.push(`测测你的上海养老金：${siteUrl}`);
  }
  return lines.join('\n');
}

/**
 * Render a high-DPI (750px logical width, 2x pixel ratio) vertical PNG poster
 * with pension breakdown, optional flexible employment comparison, and a scannable QR code.
 */
export async function generateSharePosterDataUrl(
  input: CalculatorInput,
  report: PensionCalculationReport,
  siteUrl: string,
): Promise<string> {
  const { primary, comparison } = report;
  const hasFlex = Boolean(input.enableFlexTransition && comparison);

  const width = 750;
  const height = hasFlex ? 1270 : 1060;
  const dpr = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.scale(dpr, dpr);

  // Outer background
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, height);

  // Main white card
  const pad = 28;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top gradient hero header (clipped to card top)
  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, 330, 28);
  ctx.clip();
  const grad = ctx.createLinearGradient(pad, pad, pad + cardW, pad + 330);
  grad.addColorStop(0, '#2563eb');
  grad.addColorStop(1, '#4338ca');
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, cardW, 330);

  // Decorative subtle circles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(pad + cardW - 40, pad + 50, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pad + 60, pad + 310, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Flatten bottom corners of header band
  ctx.fillStyle = '#3748d5';
  ctx.fillRect(pad, pad + 300, cardW, 30);

  const left = pad + 36;
  const contentW = cardW - 72;

  // Header badge + title
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  drawRoundedRect(ctx, left, pad + 32, 236, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 18px ${FONT_FAMILY}`;
  ctx.fillText('上海企业职工养老金测算', left + 18, pad + 55);

  // Retire date pill on top right
  const retireText = `预计 ${primary.effectiveRetireYear}年${primary.effectiveRetireMonth}月退休`;
  ctx.font = `500 18px ${FONT_FAMILY}`;
  const retireTextW = ctx.measureText(retireText).width;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  drawRoundedRect(ctx, left + contentW - retireTextW - 28, pad + 32, retireTextW + 28, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#e0e7ff';
  ctx.fillText(retireText, left + contentW - retireTextW - 14, pad + 55);

  // Hero monthly pension figure
  ctx.fillStyle = '#dbeafe';
  ctx.font = `500 22px ${FONT_FAMILY}`;
  ctx.fillText('退休当年预计月领养老金（税前）', left, pad + 114);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 66px ${FONT_FAMILY}`;
  const heroNum = formatCny(primary.totalMonthlyPension, 0);
  ctx.fillText(heroNum, left, pad + 190);
  const heroNumW = ctx.measureText(heroNum).width;
  ctx.font = `500 26px ${FONT_FAMILY}`;
  ctx.fillStyle = '#bfdbfe';
  ctx.fillText('/ 月', left + heroNumW + 10, pad + 188);

  // Present value pill
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  drawRoundedRect(ctx, left, pad + 216, contentW, 56, 14);
  ctx.fill();
  ctx.fillStyle = '#e0e7ff';
  ctx.font = `500 20px ${FONT_FAMILY}`;
  ctx.fillText(
    `折合当前购买力参考（按 ${(input.wageGrowthRate * 100).toFixed(1)}% 社平涨幅折现）`,
    left + 20,
    pad + 251,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${FONT_FAMILY}`;
  const pvText = `${formatCny(primary.presentValueMonthlyPension, 0)}/月`;
  const pvW = ctx.measureText(pvText).width;
  ctx.fillText(pvText, left + contentW - pvW - 20, pad + 252);

  // Eligibility / shortfall line inside bottom of header
  ctx.font = `500 18px ${FONT_FAMILY}`;
  if (primary.isEligible) {
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(
      `✓ 满足 ${primary.effectiveRetireYear} 年最低缴费年限（需 ${formatYears(primary.minContributionYears)}，预计累计 ${formatYears(primary.totalContributionYears)}）`,
      left,
      pad + 306,
    );
  } else {
    ctx.fillStyle = '#fde68a';
    ctx.fillText(
      `⚠ 预计累计 ${formatYears(primary.totalContributionYears)}，距最低年限还差 ${formatYears(primary.shortfallYears)}`,
      left,
      pad + 306,
    );
  }

  let y = pad + 362;

  // Breakdown bar (Basic vs Personal Account)
  const basicRatio =
    primary.totalMonthlyPension > 0 ? primary.basicPension / primary.totalMonthlyPension : 0.5;
  ctx.fillStyle = '#334155';
  ctx.font = `600 20px ${FONT_FAMILY}`;
  ctx.fillText(
    `基础养老金 ${formatCny(primary.basicPension, 0)}（${(basicRatio * 100).toFixed(1)}%）`,
    left,
    y,
  );

  const personalLabel = `个人账户 ${formatCny(primary.personalAccountPension, 0)}（${((1 - basicRatio) * 100).toFixed(1)}%）`;
  const personalLabelW = ctx.measureText(personalLabel).width;
  ctx.fillText(personalLabel, left + contentW - personalLabelW, y);

  y += 16;
  const barH = 18;
  drawRoundedRect(ctx, left, y, contentW, barH, 9);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();

  const basicW = Math.max(12, Math.min(contentW - 12, contentW * basicRatio));
  ctx.save();
  drawRoundedRect(ctx, left, y, contentW, barH, 9);
  ctx.clip();
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(left, y, basicW, barH);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(left + basicW, y, contentW - basicW, barH);
  ctx.restore();

  y += 46;

  // 2x2 Key Metrics Grid
  const gap = 18;
  const boxW = (contentW - gap) / 2;
  const boxH = 104;
  const metrics = [
    {
      label: '预计退休年龄与计发月数',
      value: formatAge(
        primary.effectiveRetireAgeWholeYears,
        primary.effectiveRetireAgeRemainingMonths,
      ),
      sub: `计发月数 ${primary.divisorMonths} 个月`,
    },
    {
      label: '累计缴费年限',
      value: formatYears(primary.totalContributionYears),
      sub: `已缴 ${input.pastContributionMonths} 个月`,
    },
    {
      label: '全生涯平均缴费指数',
      value: primary.averageContributionIndex.toFixed(3),
      sub: `退休计发基数 ${formatCny(primary.retirementCalcBase, 0)}`,
    },
    {
      label: '退休时个人账户总额',
      value: formatWanCny(primary.finalAccountBalance),
      sub: `未来自费 ${formatWanCny(primary.totalFutureOutOfPocket)}`,
    },
  ];

  metrics.forEach((m, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = left + col * (boxW + gap);
    const by = y + row * (boxH + gap);

    drawRoundedRect(ctx, bx, by, boxW, boxH, 16);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = `500 18px ${FONT_FAMILY}`;
    ctx.fillText(m.label, bx + 20, by + 32);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.fillText(m.value, bx + 20, by + 68);

    ctx.fillStyle = '#64748b';
    ctx.font = `400 16px ${FONT_FAMILY}`;
    ctx.fillText(m.sub, bx + 20, by + 92);
  });

  y += boxH * 2 + gap + 26;

  // Optional Flexible Employment Comparison Section
  if (hasFlex && comparison) {
    const flexH = 184;
    drawRoundedRect(ctx, left, y, contentW, flexH, 18);
    ctx.fillStyle = '#eef2ff';
    ctx.fill();
    ctx.strokeStyle = '#c7d2fe';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#312e81';
    ctx.font = `700 22px ${FONT_FAMILY}`;
    ctx.fillText(
      `${input.flexTransitionYear} 年转灵活就业对比（按 ${Math.round(input.flexContributionTier * 100)}% 档）`,
      left + 22,
      y + 38,
    );

    const isHigher = comparison.monthlyPensionDelta >= 0;
    const deltaSign = isHigher ? '+' : '';
    const colW = (contentW - 44) / 3;

    const flexItems = [
      {
        label: '一直留在企业基准',
        val: `${formatCny(comparison.stayInEnterprise.totalMonthlyPension, 0)}/月`,
        color: '#0f172a',
      },
      {
        label: '月养老金差额',
        val: `${deltaSign}${formatCny(comparison.monthlyPensionDelta, 0)}`,
        sub: `(${deltaSign}${formatPercent(comparison.monthlyPensionDeltaPercent)})`,
        color: isHigher ? '#059669' : '#e11d48',
      },
      {
        label: '未来自费回本周期',
        val: primary.paybackYears !== null ? `${primary.paybackYears.toFixed(1)} 年` : '—',
        sub: `未来自费 ${formatWanCny(primary.totalFutureOutOfPocket)}`,
        color: '#3730a3',
      },
    ];

    flexItems.forEach((item, idx) => {
      const ix = left + 22 + idx * colW;
      ctx.fillStyle = '#475569';
      ctx.font = `500 17px ${FONT_FAMILY}`;
      ctx.fillText(item.label, ix, y + 82);

      ctx.fillStyle = item.color;
      ctx.font = `700 26px ${FONT_FAMILY}`;
      ctx.fillText(item.val, ix, y + 120);

      if (item.sub) {
        ctx.fillStyle = '#64748b';
        ctx.font = `500 16px ${FONT_FAMILY}`;
        ctx.fillText(item.sub, ix, y + 148);
      }
    });

    y += flexH + 26;
  }

  // Divider line before QR footer
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(left + contentW, y);
  ctx.stroke();

  y += 24;

  // Footer with QR Code
  const qrSize = 152;
  const qrDataUrl = await QRCode.toDataURL(siteUrl || 'https://retireincome.local', {
    width: qrSize * 2,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
  const qrImg = await loadImage(qrDataUrl);

  // Left text CTA
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 26px ${FONT_FAMILY}`;
  ctx.fillText('扫码测测你的上海养老金', left, y + 40);

  ctx.fillStyle = '#475569';
  ctx.font = `500 19px ${FONT_FAMILY}`;
  ctx.fillText('支持 2025 延迟退休 · 中途转灵活就业对比', left, y + 76);

  ctx.fillStyle = '#2563eb';
  ctx.font = `500 17px ${FONT_FAMILY}`;
  const displayUrl = siteUrl.length > 40 ? `${siteUrl.slice(0, 39)}…` : siteUrl;
  ctx.fillText(displayUrl, left, y + 110);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `400 15px ${FONT_FAMILY}`;
  ctx.fillText('数据仅本地计算，结果仅供参考，以人社核定为准', left, y + 142);

  // Right QR code container
  const qrX = left + contentW - qrSize;
  drawRoundedRect(ctx, qrX - 8, y - 4, qrSize + 16, qrSize + 16, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.drawImage(qrImg, qrX, y + 4, qrSize, qrSize);

  return canvas.toDataURL('image/png');
}
