# Technical Design: Shanghai Pension Calculator MVP

## 1. Architecture Overview

Pure client-side SPA using **React 19 + TypeScript + Vite + Tailwind CSS + Vitest**.

```text
src/
├── domain/                       # Pure TypeScript pension engine (zero React/DOM deps)
│   ├── constants.ts              # 2026 Shanghai defaults, divisor months table (40-70), rate bounds
│   ├── retirementPolicy.ts       # 2025 delayed retirement calculator + 15->20 min years rule
│   ├── pensionEngine.ts          # Main projection engine + comparison + tier sensitivity
│   ├── types.ts                  # Input, intermediate, and result TypeScript interfaces
│   └── __tests__/
│       ├── retirementPolicy.test.ts
│       └── pensionEngine.test.ts
├── hooks/
│   └── usePersistedCalculator.ts # localStorage-backed state with schema version & reset
├── components/
│   ├── InputForm.tsx             # Structured form (Personal, Current State, Future Phases, Macro)
│   ├── ResultSummary.tsx         # Primary pension breakdown, present-value ref, eligibility banner
│   ├── FlexComparison.tsx        # Enterprise vs Flexible delta, personal cost, payback, tier table
│   └── PolicyDisclaimer.tsx      # Scope & formula transparency notes
├── App.tsx                       # Responsive 2-column desktop / stacked mobile layout
├── main.tsx
└── index.css
```

### Architectural Boundaries
- **`src/domain/`** has zero dependency on React or browser APIs. Every calculation function is deterministic and pure, making unit testing fast and future reuse (e.g., backend or mini-program) trivial.
- **UI components** receive typed props and dispatch field updates; no pension math lives in JSX.

## 2. Core Data Contracts (`src/domain/types.ts`)

```ts
export type EmployeeCategory = 'male' | 'female_55' | 'female_50';

export interface CalculatorInput {
  // Personal & Policy
  birthYear: number;                 // e.g. 1990
  birthMonth: number;                // 1..12
  category: EmployeeCategory;
  useCustomRetirementAge: boolean;
  customRetirementAgeYears: number;  // integer/decimal override when enabled
  applyFlexFemale55Track: boolean;   // applies 55->58 track when female_50 switches to flex

  // Current Accumulated State (from Suishenban / 随申办)
  currentYear: number;               // default 2026
  currentMonth: number;              // default 1..12 (derived from today or user-editable)
  pastContributionYears: number;     // >= 0
  currentAccountBalance: number;     // >= 0 (CNY)
  pastAvgIndex: number;              // 0.6..3.0 (default 1.0)

  // Future Phase 1: Enterprise Employee
  enterpriseMonthlyBase: number;     // CNY/month (clamped to [0.6, 3.0] * currentBase)

  // Future Phase 2: Flexible Employment Transition
  enableFlexTransition: boolean;
  flexTransitionYear: number;        // year when flexible employment starts
  flexContributionTier: number;      // 0.6..3.0 (e.g. 0.6 = 60%, 1.0 = 100%)

  // Macro Assumptions
  currentShanghaiBase: number;       // default 12577 (2026 Shanghai calculation base)
  wageGrowthRate: number;            // decimal, default 0.03 (3%)
  accountInterestRate: number;       // decimal, default 0.03 (3%)
}
```

## 3. Mathematical & Policy Model

### 3.1 2025 Gradual Delayed Retirement (`retirementPolicy.ts`)
Let `effectiveCategory = (category === 'female_50' && enableFlexTransition && applyFlexFemale55Track) ? 'female_55' : category`.

- **`male`** (orig 60):
  - `birth < 1965-01`: delay `0` months
  - `1965-01 <= birth <= 1976-12`: `delay = Math.floor(monthDiff(birth, 1965-01) / 4) + 1` (1..36 months)
  - `birth >= 1977-01`: delay `36` months (63y 0m)
- **`female_55`** (orig 55):
  - `birth < 1970-01`: delay `0` months
  - `1970-01 <= birth <= 1981-12`: `delay = Math.floor(monthDiff(birth, 1970-01) / 4) + 1` (1..36 months)
  - `birth >= 1982-01`: delay `36` months (58y 0m)
- **`female_50`** (orig 50):
  - `birth < 1975-01`: delay `0` months
  - `1975-01 <= birth <= 1984-12`: `delay = Math.floor(monthDiff(birth, 1975-01) / 2) + 1` (1..60 months)
  - `birth >= 1985-01`: delay `60` months (55y 0m)

Statutory retirement date = `birthDate + origAgeYears * 12 + delayMonths`.

### 3.2 Minimum Contribution Years
- `retireYear <= 2029`: `15.0` years
- `2030 <= retireYear <= 2038`: `15 + (retireYear - 2029) * 0.5` years
- `retireYear >= 2039`: `20.0` years

### 3.3 Divisor Months (`计发月数`)
National standard table indexed by integer retirement age (`Math.floor(effectiveRetirementAgeYears)`, clamped to `[40, 70]`):
- Key entries: `50 -> 195`, `55 -> 170`, `58 -> 152`, `60 -> 139`, `63 -> 117`, `65 -> 101`.

### 3.4 Year-by-Year Forward Projection (`pensionEngine.ts`)
From `(currentYear, currentMonth)` to `(retireYear, retireMonth)`:
1. Compute `initialEnterpriseIndex = clamp(enterpriseMonthlyBase / currentShanghaiBase, 0.6, 3.0)`.
   - Future enterprise contribution index stays at `initialEnterpriseIndex` (equivalent to enterprise base tracking social average wage growth — clean, stable MVP assumption; documented in UI).
2. Iterate calendar years `y` from `currentYear` to `retireYear`:
   - `monthsInYear`: exact remaining months in `currentYear`, `12` in full intermediate years, and `retireMonth - 1` (or exact elapsed months) in `retireYear`. If already past retirement date, future months = `0`.
   - `socialBase(y) = currentShanghaiBase * (1 + wageGrowthRate)^(y - currentYear)`.
   - `isFlex = enableFlexTransition && y >= flexTransitionYear`.
   - `yearIndex = isFlex ? clamp(flexContributionTier, 0.6, 3.0) : initialEnterpriseIndex`.
   - `monthlyBase = socialBase(y) * yearIndex`.
   - `yearAccountContribution = monthlyBase * 0.08 * monthsInYear`.
   - `yearPersonalOutOfPocket = monthlyBase * (isFlex ? 0.20 : 0.08) * monthsInYear`.
   - Interest compounding:
     - `balance = balance * (1 + accountInterestRate * (monthsInYear / 12)) + yearAccountContribution * (1 + accountInterestRate * (monthsInYear / 24))`
     *(For full 12-month years, this equals `balance * (1 + r) + contrib * (1 + r/2)`, matching standard mid-year accrual.)*
   - Accumulate `futureIndexMonths += yearIndex * monthsInYear`, `futureMonths += monthsInYear`, `enterpriseOutOfPocket`, `flexOutOfPocket`.
3. Final Pension Calculation:
   - `pastMonths = pastContributionYears * 12`
   - `totalMonths = pastMonths + futureMonths`
   - `totalYears = totalMonths / 12`
   - `avgIndex = totalMonths > 0 ? (pastMonths * pastAvgIndex + futureIndexMonths) / totalMonths : 0`
   - `retirementCalcBase = socialBase(retireYear)`
   - `basicPension = retirementCalcBase * ((1 + avgIndex) / 2) * totalYears * 0.01`
   - `personalAccountPension = balance / divisorMonths`
   - `totalMonthlyPension = basicPension + personalAccountPension`
   - `yearsToRetirement = futureMonths / 12`
   - `presentValuePension = totalMonthlyPension / Math.pow(1 + wageGrowthRate, yearsToRetirement)`

### 3.5 Comparison & Tier Sensitivity
- **Stay-in-Enterprise Baseline**: Run the exact same engine with `enableFlexTransition = false` (and original `category` without flex track override). Compute `pensionDelta = flexResult.totalMonthlyPension - stayResult.totalMonthlyPension`.
- **Payback Period (`回本年数`)**: `totalFuturePersonalOutOfPocket / (totalMonthlyPension * 12)` (guarded against divide-by-zero).
- **Tier Sensitivity Table**: Run the engine for flexible tiers `[0.6, 1.0, 2.0]` (plus user's custom tier if different), showing current-year monthly flex payment (`currentShanghaiBase * tier * 0.20`), estimated monthly pension, future personal cost, and payback years.

## 4. State Persistence & Validation

- `usePersistedCalculator` stores inputs under `localStorage` key `shanghai_pension_mvp_v1`.
- On load, merges parsed JSON over `DEFAULT_INPUT` with numeric clamping/sanitization so corrupted or older storage never crashes the app.
- Validation rules:
  - Numeric inputs clamp or show inline validation messages (e.g., negative balances, birth year outside `1950..2010`, transition year outside `[currentYear, retireYear]`).
  - If `flexTransitionYear > retireYear`, show a friendly note that transition occurs after retirement so it has no effect.

## 5. Trade-offs & Decisions

- **Enterprise base grows with social average wage**: Keeps `enterpriseIndex` constant rather than requiring a separate personal salary growth rate input, reducing form clutter while avoiding unrealistic index decay over 20–30 years.
- **No external charting library required for MVP**: Clean CSS/SVG horizontal stacked bars (Basic vs. Personal Account) and comparison cards keep bundle size minimal and avoid heavy chart dependencies.
- **Rollback**: Since the repo is greenfield, all application files live under standard Vite paths (`package.json`, `index.html`, `src/`, `vite.config.ts`) cleanly separated from `.trellis/`.
