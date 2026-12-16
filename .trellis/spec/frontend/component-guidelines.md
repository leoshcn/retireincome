# Component Guidelines

> How components are built in this project.

---

## Overview

<!--
Document your project's component conventions here.

Questions to answer:
- What component patterns do you use?
- How are props defined?
- How do you handle composition?
- What accessibility standards apply?
-->

(To be filled by the team)

---

## Component Structure

<!-- Standard structure of a component file -->

(To be filled by the team)

---

## Props Conventions

<!-- How props should be defined and typed -->

(To be filled by the team)

---

## Styling Patterns

<!-- How styles are applied (CSS modules, styled-components, Tailwind, etc.) -->

(To be filled by the team)

---

## Accessibility

<!-- A11y requirements and patterns -->

(To be filled by the team)

---

## Common Mistakes

### 受控数字输入框在移动端删到最后一位时回弹为无法删除的 `0`

- **不要**直接将 `<input type="number" value={numericState} />` 与 `Number(e.target.value)` 绑定：`Number("") === 0` 会导致用户退格删空最后一位时立即被写回 `0`，在手机端形成无法删除的 `0`（且小数点中间态如 `"3."` 易异常）。
- **应当**使用 [NumericInput.tsx](file:///home/t3/.t3/projects/retireincome/src/components/NumericInput.tsx)（配合 [numericInput.ts](file:///home/t3/.t3/projects/retireincome/src/utils/numericInput.ts)）：聚焦期间维护字符串草稿 `draft` 允许 `""` 与小数中间态，失焦（`onBlur`）时再按 `fallback` 兜底，非聚焦时自动同步外部 `value`。
