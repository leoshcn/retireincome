# Implementation Plan: 用其他 AI Agent 校验计算规则

## Ordered Checklist

1. **Create pure Markdown export builder** (`src/utils/ruleVerificationExport.ts`):
   - Implement `buildRuleVerificationMarkdown` and `getRuleVerificationFilename`.
   - Read all policy constants and `DIVISOR_MONTHS_TABLE` from `src/domain/constants.ts`.
   - Ensure `includeUserCase: false` omits all user-specific inputs/results, and `includeUserCase: true` appends formatted input parameters + primary/comparison results.
2. **Add unit tests** (`src/utils/__tests__/ruleVerificationExport.test.ts`):
   - Verify default mode includes structured verification prompt, all policy constants, full 40–70 divisor table, and excludes user personal values.
   - Verify `includeUserCase: true` includes user input parameters, primary pension result, and flexible-employment comparison when enabled.
   - Verify filename formatting with deterministic `exportDate`.
3. **Create modal component** (`src/components/RuleVerifyModal.tsx`):
   - Responsive modal matching `SharePosterModal.tsx` styling.
   - Scrollable Markdown preview, privacy-safe default-off checkbox with warning when enabled, Escape-to-close, clipboard copy (with fallback), and `.md` Blob download.
4. **Wire entry points**:
   - Update `src/components/PolicyDisclaimer.tsx` to accept `onOpenRuleVerify` and render the「用 AI 校验规则」button.
   - Update `src/App.tsx` to add `ruleVerifyOpen` state, Header button, `PolicyDisclaimer` prop, and `<RuleVerifyModal />`.
5. **Run verification suite**:
   - `npm run typecheck`
   - `npm run lint`
   - `npm test`
   - `npm run build`

## Validation Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Risky Files / Rollback Points

- `src/App.tsx`: Header layout on narrow mobile screens (keep button sizing compact so header stays single-row without overflowing).
- All calculation engine files (`src/domain/*.ts`) remain untouched.
