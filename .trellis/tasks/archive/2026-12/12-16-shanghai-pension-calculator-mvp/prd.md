# Shanghai Pension Calculator MVP

## Goal

Build a client-side web application MVP that allows Shanghai enterprise employees to input their current social security accumulation and future career plan—specifically including a mid-career transition to flexible employment in a chosen year—and immediately see their estimated monthly retirement pension, breakdown, and comparison against staying in enterprise employment.

## Confirmed Context

- Greenfield repository at `/home/t3/.t3/projects/retireincome` (Node.js `v22.23.5`, npm `10.9.9`).
- Domain rules verified in [shanghai-pension-rules.md](research/shanghai-pension-rules.md):
  - Shanghai enterprise employees and flexible employment participants share the same pension formula: `Basic Pension + Personal Account Pension`, with `8%` of contribution base credited to the personal account.
  - 2026 Shanghai pension calculation base reference: `12,577` CNY/month; contribution base bounds: `60%–300%` of social average wage.
  - Out-of-pocket personal contribution rate: `8%` (enterprise employee) vs. `20%` (flexible employment: `8%` personal account + `12%` pooling fund).

## Requirements

### R1. Input Model — Current Accumulation + Future Two-Phase Projection
- **Personal & Policy Profile**:
  - Birth year and birth month.
  - Employee category: Male (`男职工`), Female Management/Technical (`女管理/技术岗`, orig 55), Female Production Worker (`女生产操作岗`, orig 50).
  - Optional manual retirement age override (supports flexible early/delayed retirement or custom target age).
- **Current Accumulated State** (supports both experienced workers reading from 随申办 and zero-start users with `0` years / `0` balance):
  - Accumulated contribution years (supports decimal or years + months).
  - Current personal account balance (CNY).
  - Historical average contribution index (optional; defaults to `1.0` or derived from current base, bounded `0.6–3.0`).
- **Future Phase 1 — Enterprise Employee**:
  - Current monthly contribution base (CNY, auto-clamped to Shanghai `60%–300%` bounds with clear feedback when clamped).
- **Future Phase 2 — Flexible Employment Transition**:
  - Toggle to enable/disable transitioning to flexible employment.
  - Transition year (current year or any future year before retirement).
  - Flexible employment contribution tier (`60%–300%` slider/presets such as `60%`, `100%`, `200%`, `300%`, or custom monthly base).
- **Macro Assumptions** (collapsible advanced settings with sensible Shanghai defaults):
  - Current Shanghai pension calculation base (default `12,577` CNY/month for 2026).
  - Expected annual social average wage growth rate (default `3.0%`).
  - Expected personal account annual interest rate (default `3.0%`).

### R2. 2025 Delayed Retirement & Eligibility Rules
- Automatically compute statutory delayed retirement year/month from birth year/month and employee category under the 2025 national gradual delayed retirement schedule:
  - Male: `60 → 63` (+1 month per 4 months born 1965-01 to 1976-12; 63 for 1977+).
  - Female (orig 55): `55 → 58` (+1 month per 4 months born 1970-01 to 1981-12; 58 for 1982+).
  - Female (orig 50): `50 → 55` (+1 month per 2 months born 1975-01 to 1984-12; 55 for 1985+).
- Automatically compute statutory minimum contribution years based on retirement year (`15` years through 2029, `+0.5` years/year from 2030 to `20` years in 2039+).
- When a female production worker (`orig 50`) enables flexible employment transition, display a policy notice that Shanghai flexible employment typically follows the `55 → 58` track, with a one-click toggle to apply that track.
- When projected total contribution years at retirement fall below the statutory minimum, show a prominent eligibility warning indicating the exact shortfall (years/months) rather than presenting an invalid pension as guaranteed.

### R3. Pension Calculation & Results Display
- Real-time client-side calculation as inputs change (no submit latency).
- **Primary Result Card**:
  - Total estimated monthly pension at retirement (nominal CNY/month) + breakdown into **Basic Pension (基础养老金)** and **Personal Account Pension (个人账户养老金)**.
  - Reference deflated value (today's purchasing power discounted by wage growth assumption) clearly labeled as reference.
  - Key intermediate metrics: effective retirement year/month & age, total contribution years vs. statutory minimum, lifetime average contribution index, projected personal account balance at retirement, divisor months (`计发月数`), and projected retirement-year calculation base.
- **Flexible Employment Comparison & Cost Panel** (displayed when transition is enabled):
  - Side-by-side comparison against "Stay in Enterprise at current base until retirement": monthly pension delta (CNY and %).
  - Future personal out-of-pocket contribution totals (enterprise `8%` phase + flexible employment `20%` phase) and estimated payback period (`回本年数 = 个人未来自费累计总额 / 年养老金`, plus total-career note).
  - Quick tier comparison table comparing flexible employment at `60%`, `100%`, `200%`, and current selected tier (showing monthly flexible payment today, estimated monthly pension, future personal cost, and payback years).
- Clear disclaimer noting MVP assumptions (post-1993 standard enterprise employees without transitional pension; actual pension subject to Shanghai HRSS final calculation).

### R4. Architecture & Persistence
- Pure client-side SPA built with **React + TypeScript + Vite** (no backend or database).
- Pure, framework-agnostic TypeScript calculation engine covered by **Vitest** unit tests.
- Auto-save user inputs to `localStorage` with a "Reset to defaults" action.
- Responsive layout usable on both desktop and mobile viewports.

## Acceptance Criteria

- [ ] **AC1 — Core Shanghai Formula Accuracy**: Given known inputs (e.g., 2026 base `12,577`, zero wage growth, zero interest, fixed `1.0` index, 30 total years, retiring at 60 with divisor `139`), the calculator produces exact Basic Pension (`12577 * 1.0 * 30 * 0.01 = 3773.10`) and Personal Account Pension (`balance / 139`) verified by automated unit tests.
- [ ] **AC2 — Flexible Employment Transition**: Enabling transition in year `Y` applies enterprise `8%` personal cost before `Y` and flexible employment `20%` personal cost + selected tier (`60%–300%`) from `Y` through retirement, updating average contribution index, personal account accumulation, and monthly pension accordingly.
- [ ] **AC3 — 2025 Delayed Retirement & Min Years**: Birth dates across boundary cohorts (e.g., Male 1964-12, 1965-01, 1976-12, 1977-01; Female-55 1970-01, 1981-12; Female-50 1975-01, 1984-12) produce exact statutory retirement year/month and minimum contribution years (`15` for ≤2029, `15.5` for 2030, `20` for ≥2039); manual override works and updates divisor months and projection horizon.
- [ ] **AC4 — Female Worker → Flexible Employment Notice**: Selecting Female Production Worker (`orig 50`) and enabling flexible employment displays the `55 → 58` policy notice and allows switching tracks.
- [ ] **AC5 — Insufficient Years Warning**: When projected total contribution years < statutory minimum for the retirement year, a clear warning displays the shortfall instead of silently treating the user as eligible.
- [ ] **AC6 — Comparison & Tier Table**: When flexible employment transition is enabled, the UI displays the delta vs. staying in enterprise, future personal out-of-pocket total, payback years, and a `60% / 100% / 200%` tier comparison table.
- [ ] **AC7 — Persistence & Reset**: Reloading the page restores previously entered inputs from `localStorage`; clicking reset restores defaults cleanly.
- [ ] **AC8 — Quality Gates**: `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass with zero errors.

## Out of Scope

- Cities other than Shanghai.
- Urban-rural resident pension (`城乡居民养老保险`) and civil servant / public institution pension (`机关事业单位养老保险`).
- Pre-1993 transitional pension (`过渡性养老金` / `视同缴费年限`).
- Year-by-year manual editable contribution schedule table.
- User accounts, backend APIs, or cloud storage.
- Medical insurance (`医保`) or housing provident fund (`公积金`) calculations.
