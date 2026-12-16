# Implementation Plan: Shanghai Pension Calculator MVP

## Ordered Checklist

1. **Scaffold Vite + React + TypeScript + Tailwind + Vitest project**
   - Initialize `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts` (or combined `vite.config.ts`), `eslint.config.js`, `index.html`, and Tailwind CSS v4 setup.
   - Add npm scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`.
   - Verify empty scaffold builds cleanly.

2. **Implement Domain Engine (`src/domain/`)**
   - Create `src/domain/types.ts` and `src/domain/constants.ts` (2026 Shanghai base `12,577`, divisor months table `40–70`, rate bounds).
   - Create `src/domain/retirementPolicy.ts` (2025 gradual delayed retirement schedule + 15→20 minimum contribution years + female worker→flex 55→58 track handling).
   - Create `src/domain/pensionEngine.ts` (year-by-year projection, basic + personal account pension, present-value reference, stay-in-enterprise baseline comparison, tier sensitivity table).

3. **Write Domain Unit Tests (`src/domain/__tests__/`)**
   - `retirementPolicy.test.ts`: Test exact cohort boundaries for Male (1964-12, 1965-01, 1976-12, 1977-01), Female-55 (1969-12, 1970-01, 1981-12, 1982-01), Female-50 (1974-12, 1975-01, 1984-12, 1985-01), and min contribution years (2029→15, 2030→15.5, 2039→20).
   - `pensionEngine.test.ts`: Test exact hand-verified formula outputs (AC1), flexible employment transition mid-career (AC2), base clamping at 60% and 300%, insufficient years shortfall warning (AC5), already-retired edge case, and comparison/tier sensitivity consistency (AC6).

4. **Implement Persistence Hook & UI Components (`src/hooks/`, `src/components/`, `src/App.tsx`)**
   - `usePersistedCalculator.ts`: Safe `localStorage` read/write + reset to defaults.
   - `InputForm.tsx`: Clean grouped sections (Personal & Retirement, Current Accumulation, Enterprise Phase, Flexible Employment Transition, Collapsible Macro Assumptions), inline clamping/policy notices (including Female-50 → Flex 55→58 notice).
   - `ResultSummary.tsx`: Primary monthly pension card, Basic vs. Personal Account visual bar, present-value reference, key intermediate metrics grid, insufficient contribution years alert.
   - `FlexComparison.tsx`: Stay-in-enterprise vs. flexible employment delta card, personal out-of-pocket breakdown & payback years, `60% / 100% / 200%` tier comparison table.
   - `PolicyDisclaimer.tsx`: Transparent formula & scope notes.
   - `App.tsx`: Responsive 2-column desktop / stacked mobile layout with clean Chinese typography and reset button.

5. **Verification & Quality Gates**
   - Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
   - Smoke-test the built app logic and verify all Acceptance Criteria (AC1–AC8).

## Validation Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Risky Areas & Edge Cases to Watch

- **Partial first & last year month math**: Ensure `(currentYear, currentMonth)` to `(retireYear, retireMonth)` does not double-count or drop months, and handles `retireYear <= currentYear` gracefully without negative loops or `NaN`.
- **Base clamping UX**: When a user enters an enterprise monthly base below 60% or above 300% of `currentShanghaiBase`, clamp in calculation and surface a subtle inline hint so the user knows Shanghai's statutory floor/ceiling was applied.
- **Female-50 → Flex transition**: Make sure the stay-in-enterprise baseline uses the original `female_50` retirement age while the flex scenario uses `female_55` when the user opts into the 55→58 track, so the comparison accurately reflects real policy impact.

## Follow-up Checks Before `task.py start`

- Confirm user explicitly approves the final planning summary.
- Run `python3 ./.trellis/scripts/task.py start 12-16-shanghai-pension-calculator-mvp` only after approval.
