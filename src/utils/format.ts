export function formatCny(amount: number, decimals = 0): string {
  if (!Number.isFinite(amount)) {
    return '¥0';
  }
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatWanCny(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '0 万元';
  }
  if (Math.abs(amount) >= 10000) {
    return `${(amount / 10000).toFixed(2)} 万元`;
  }
  return formatCny(amount, 0);
}

export function formatYears(years: number): string {
  if (!Number.isFinite(years)) {
    return '0 年';
  }
  const rounded = Math.round(years * 10) / 10;
  return `${rounded} 年`;
}

export function formatAge(wholeYears: number, remainingMonths: number): string {
  if (remainingMonths <= 0) {
    return `${wholeYears} 岁`;
  }
  return `${wholeYears} 岁 ${remainingMonths} 个月`;
}

export function formatPercent(ratio: number, decimals = 1): string {
  if (!Number.isFinite(ratio)) {
    return '0%';
  }
  return `${(ratio * 100).toFixed(decimals)}%`;
}
