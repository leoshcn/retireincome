# Directory Structure

> Module organization and file layout for the `retireincome` frontend SPA.

## Layout

```text
src/
├── domain/                # Pure TypeScript calculation engine (zero React/DOM imports)
│   ├── constants.ts       # Policy defaults, divisor tables, rate bounds
│   ├── retirementPolicy.ts# 2025 delayed retirement & min years rules
│   ├── pensionEngine.ts   # Forward projection, comparisons, tier sensitivity
│   ├── types.ts           # Shared input/output TypeScript contracts
│   └── __tests__/         # Vitest unit tests (*.test.ts)
├── hooks/                 # React state & browser persistence hooks
├── components/            # Presentational & form UI components
├── utils/                 # Pure display formatters, share poster & AI rule-verification export
├── App.tsx                # Top-level layout & state wiring
├── main.tsx
└── index.css              # Tailwind CSS v4 entry
```

## Boundaries

- **Pure Domain Rule**: Files under `src/domain/` MUST NOT import `react`, `window`, or DOM APIs. All pension calculations remain deterministic and testable in Node via `vitest`.
- **No Math in JSX**: Components under `src/components/` render typed results from `PensionCalculationReport` and emit field updates via callbacks; they must not duplicate policy formulas.
- **Rule Export Sync**: `src/utils/ruleVerificationExport.ts` interpolates numeric policy constants directly from `src/domain/constants.ts`. When modifying policy formulas or assumptions in `src/domain/retirementPolicy.ts` or `src/domain/pensionEngine.ts`, update the corresponding prose sections in `src/utils/ruleVerificationExport.ts` and keep `includeUserCase` defaulting to `false` (privacy-first).
