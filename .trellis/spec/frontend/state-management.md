# State Management

> Local state and browser persistence conventions for `retireincome`.

## Calculator State & `localStorage` Persistence

- **Hook**: `src/hooks/usePersistedCalculator.ts`
- **Storage Key**: `shanghai_pension_mvp_v1` (versioned key to avoid breaking changes on schema updates)
- **Sanitization Rule**: Always merge parsed JSON over `DEFAULT_CALCULATOR_INPUT` and validate every numeric field with `Number.isFinite(...)` and enum fields against allowed literals. Corrupted or partial `localStorage` data must fall back to defaults without throwing or producing `NaN`.
- **Derived State**: Compute `PensionCalculationReport` via `useMemo(() => calculatePensionReport(input), [input])` in `App.tsx`; never store derived calculation outputs in React state or `localStorage`.
