# Technical Design: 用其他 AI Agent 校验计算规则

## 1. Architecture & Boundaries

Follow `.trellis/spec/frontend/directory-structure.md`:
- Keep rule-export text generation pure, deterministic, and DOM-free under `src/utils/ruleVerificationExport.ts` so it is directly unit-testable in Node via Vitest.
- Keep all React state, clipboard copy, Blob download, and modal interaction in `src/components/RuleVerifyModal.tsx`.
- Wire modal open/close state in `src/App.tsx` and pass an `onOpenRuleVerify` callback into `src/components/PolicyDisclaimer.tsx`.

## 2. Module Contracts

### `src/utils/ruleVerificationExport.ts`

```ts
export interface RuleVerificationExportOptions {
  includeUserCase: boolean;
  input?: CalculatorInput;
  report?: PensionCalculationReport;
  exportDate?: Date;
}

export function buildRuleVerificationMarkdown(
  options: RuleVerificationExportOptions,
): string;

export function getRuleVerificationFilename(exportDate?: Date): string;
```

Key design points:
- Imports constants directly from `../domain/constants` (`SHANGHAI_DEFAULT_CALC_BASE`, `MIN_CONTRIBUTION_INDEX`, `MAX_CONTRIBUTION_INDEX`, `PERSONAL_ACCOUNT_CREDIT_RATE`, `ENTERPRISE_PERSONAL_RATE`, `FLEX_PERSONAL_RATE`, `DIVISOR_MONTHS_TABLE`, `EMPLOYEE_CATEGORY_LABELS`).
- Uses existing formatters from `./format` (`formatAge`, `formatCny`, `formatPercent`, `formatWanCny`, `formatYears`) when `includeUserCase` is true.
- When `includeUserCase` is `false`, `input` and `report` are ignored completely — guaranteeing zero personal data leakage.
- `exportDate` defaults to `new Date()` and formats as `YYYY-MM-DD` (local date) so tests can pass a fixed date for deterministic assertions.
- `getRuleVerificationFilename` returns `shanghai-pension-rules-YYYY-MM-DD.md` (or `shanghai-pension-rules-with-case-YYYY-MM-DD.md` / uniform filename — keeping `shanghai-pension-rules-YYYY-MM-DD.md` simple and predictable).

### Markdown Document Structure

1. **Title & Export Metadata**: 系统名称、导出日期、核验目标说明。
2. **给 AI Agent 的核验指令（Prompt）**:
   - 明确要求先联网检索中国国家人社部、全国人大常委会及上海市人社局最新官方文件。
   - 要求逐项核对以下 6 个模块并输出结构化核验表（核验项 / 本系统规则 / 核验状态：`准确` / `需更新` / `存在差异或简化` / 最新官方依据与链接）。
   - 如果包含用户案例，额外要求按核验后的口径对用户案例做一次交叉复算并说明差异。
3. **规则一：适用范围与边界**
4. **规则二：2025 渐进式延迟退休与最低缴费年限**（完整列出男/女55/女50的出生年月区间、延月步长与上限，以及 2029/2030–2038/2039+ 最低缴费年限规则）
5. **规则三：上海缴费基数与缴费比例常量**（直接插值 `constants.ts` 常量）
6. **规则四：个人账户计发月数表（40–70 岁）**（直接遍历 `DIVISOR_MONTHS_TABLE` 输出 Markdown 表格，并说明按整岁向下取整与 `[40, 70]` 裁剪）
7. **规则五：养老金计发公式与模型简化假设**（基础养老金、个人账户养老金、逐年复利与期中计息公式、女 50 岗转灵活就业 55 岁轨道、企业指数不变假设、折现现值与回本年限）
8. **（仅当 `includeUserCase === true`）附录：当前测算参数与系统输出结果（供交叉复算）**

### `src/components/RuleVerifyModal.tsx`

Props:
```ts
interface RuleVerifyModalProps {
  open: boolean;
  onClose: () => void;
  input: CalculatorInput;
  report: PensionCalculationReport;
}
```

Behavior:
- Local state: `includeUserCase` (initial `false`, reset to `false` whenever modal closes so reopening always starts privacy-safe), `copied` (boolean with 2s timeout).
- Keyboard accessibility: `Escape` key closes modal while open.
- Memoizes generated Markdown via `useMemo(() => buildRuleVerificationMarkdown({ includeUserCase, input, report }), [includeUserCase, input, report])`.
- Preview area: read-only `<pre>` / monospace scrollable container showing the exact Markdown string that will be copied or downloaded.
- Privacy toggle: checkbox + clear amber notice banner when enabled.
- Export actions:
  - Primary button: 「一键复制 Prompt」（`navigator.clipboard.writeText` with `textarea` + `execCommand('copy')` fallback, matching `SharePosterModal.tsx`）.
  - Secondary button: 「下载 .md 文件」（`new Blob([markdown], { type: 'text/markdown;charset=utf-8' })` + temporary object URL + `URL.revokeObjectURL` cleanup）.

### `src/App.tsx` & `src/components/PolicyDisclaimer.tsx`

- `App.tsx`:
  - Add `ruleVerifyOpen` state.
  - Add a compact secondary button in the Header right action group (e.g. `ShieldCheck` or `Sparkles` icon + `AI 校验` on `sm:` and concise icon/text on mobile so it fits alongside `分享海报` and `恢复默认` without wrapping).
  - Pass `onOpenRuleVerify={() => setRuleVerifyOpen(true)}` to `<PolicyDisclaimer />`.
  - Render `<RuleVerifyModal open={ruleVerifyOpen} onClose={() => setRuleVerifyOpen(false)} input={input} report={report} />`.
- `PolicyDisclaimer.tsx`:
  - Accept optional `onOpenRuleVerify?: () => void`.
  - Render a clear button「用 AI 校验规则」in the card header row (right-aligned, wraps cleanly on narrow screens).

## 3. Compatibility, Risks & Trade-offs

- **Single source of truth**: Numeric policy constants are interpolated directly from `constants.ts`. Formula descriptions are prose aligned with `retirementPolicy.ts` and `pensionEngine.ts`; unit tests will assert that all key constants and divisor table rows appear in the exported Markdown.
- **Zero regressions**: No changes to `pensionEngine.ts`, `retirementPolicy.ts`, `constants.ts`, or `usePersistedCalculator.ts` persistence format.
- **Rollback**: Purely additive feature; reverting the new files and the small wiring in `App.tsx` / `PolicyDisclaimer.tsx` cleanly restores prior behavior.
