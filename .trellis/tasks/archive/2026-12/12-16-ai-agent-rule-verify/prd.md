# 增加用其他 AI Agent 校验计算规则功能

## Goal

允许用户在页面中导出系统当前实际使用的上海企业职工养老金计算规则与结构化核验 Prompt，方便用户复制粘贴或下载 `.md` 文件交给自己常用的联网 AI Agent（如 ChatGPT、Claude、Kimi、豆包、Perplexity 或本地 CLI Agent），由外部 Agent 联网核验本系统的政策参数、公式口径与时效性是否准确。

## Background & Codebase Anchors

- 本项目为纯前端 React + TypeScript 单页应用（[App.tsx](file:///home/t3/.t3/projects/retireincome/src/App.tsx)），核心原则是本地计算、不上传用户隐私数据（[README.md](file:///home/t3/.t3/projects/retireincome/README.md)）。
- 系统全部政策常量与计算规则由以下领域模块定义：
  - [constants.ts](file:///home/t3/.t3/projects/retireincome/src/domain/constants.ts)：上海默认计发基数（`SHANGHAI_DEFAULT_CALC_BASE`）、缴费指数上下限（`MIN_CONTRIBUTION_INDEX` / `MAX_CONTRIBUTION_INDEX`）、个人账户划入比例（`PERSONAL_ACCOUNT_CREDIT_RATE`）、个人自付比例（`ENTERPRISE_PERSONAL_RATE` / `FLEX_PERSONAL_RATE`）、40–70 岁国家计发月数表（`DIVISOR_MONTHS_TABLE`）。
  - [retirementPolicy.ts](file:///home/t3/.t3/projects/retireincome/src/domain/retirementPolicy.ts)：2025 渐进式延迟退休规则（`calculateStatutoryRetirement`）、最低缴费年限阶梯（`getMinContributionYears`）、计发月数取整与区间裁剪规则（`getDivisorMonths`）。
  - [pensionEngine.ts](file:///home/t3/.t3/projects/retireincome/src/domain/pensionEngine.ts)：基础养老金与个人账户养老金公式、逐年复利及当年缴费期中计息公式、女 50 岗转灵活就业按 55 岁轨道规则、企业基数随社平同步增长假设、折现现值与回本年限计算。
- 现有 UI 入口与弹窗参考：顶部栏 [App.tsx:26-63](file:///home/t3/.t3/projects/retireincome/src/App.tsx#L26-L63)、口径说明卡片 [PolicyDisclaimer.tsx](file:///home/t3/.t3/projects/retireincome/src/components/PolicyDisclaimer.tsx)、分享弹窗 [SharePosterModal.tsx](file:///home/t3/.t3/projects/retireincome/src/components/SharePosterModal.tsx)。

## Requirements

### R1. 结构化规则校验文本生成（Markdown）
- 生成一份自包含、可直接发送给任意联网 AI Agent 的 Markdown 文本，包含：
  1. **核验任务指令（Prompt）**：要求外部 AI Agent 联网检索中国国家人社部与上海市人社局最新官方政策，逐项核验本系统规则是否最新、准确，并按结构化表格/清单输出每项的核验结论（准确 / 需更新 / 存在差异）、最新官方依据与出处链接。
  2. **系统适用范围与口径边界**：明确仅适用于 1993 年及以后参保的上海市企业职工（含中途转灵活就业），不含过渡性养老金、城乡居民养老保险及机关事业单位养老保险。
  3. **核心政策常量与参数**：直接引用 [constants.ts](file:///home/t3/.t3/projects/retireincome/src/domain/constants.ts) 中的实时常量值，包括默认上海计发基数、缴费基数上下限（60%–300%）、个人账户划入比例（8%）、个人自付缴费比例（企业 8% / 灵活就业 20%）、完整 40–70 岁个人账户计发月数表。
  4. **延迟退休与缴费年限规则**：准确描述 [retirementPolicy.ts](file:///home/t3/.t3/projects/retireincome/src/domain/retirementPolicy.ts) 实现的男 60→63、女 55→58、女 50→55 出生年月区间与延月步长，以及 2030–2038 最低缴费年限逐年 +0.5 年至 20 年的规则。
  5. **核心计算公式与模型简化假设**：准确描述 [pensionEngine.ts](file:///home/t3/.t3/projects/retireincome/src/domain/pensionEngine.ts) 中的基础养老金公式、个人账户养老金公式、逐年复利与期中计息方式、女 50 岗转灵活就业按 55 岁轨道规则、企业阶段指数保持稳定假设、折现现值与回本年限口径。
  6. **元信息**：标注导出日期（本地日期）与数据口径说明，便于联网 Agent 判断时效性。

### R2. 隐私优先与可选附带个人测算快照
- **默认状态**：导出文本仅包含纯系统计算规则与核验 Prompt，不包含任何用户个人输入的敏感数据（如出生年月、工资基数、账户余额、测算结果等）。
- **可选开关**：弹窗内提供默认关闭的复选框「附带我当前的参数与测算结果（便于 AI 顺便复算）」。
- 勾选后，文本末尾实时追加「当前测算案例（供交叉复算）」段落（包含用户当前输入参数及主方案/灵活就业对比的关键结果），并在开关下方显示清晰的隐私提示（提醒用户外部 AI 平台可能留存对话内容）。取消勾选后立即从导出文本中移除。

### R3. 页面入口与弹窗交互
- **双入口**：
  - 顶部 Header 右侧（[App.tsx](file:///home/t3/.t3/projects/retireincome/src/App.tsx)）新增轻量按钮（如「AI 校验」），在移动端与桌面端均保持整洁不拥挤。
  - 「测算口径与免责说明」卡片（[PolicyDisclaimer.tsx](file:///home/t3/.t3/projects/retireincome/src/components/PolicyDisclaimer.tsx)）内新增「用 AI 校验规则」入口按钮。
- **预览与导出弹窗**：
  - 点击任一入口打开响应式弹窗（移动端底部抽屉、桌面端居中弹窗，视觉风格与 [SharePosterModal.tsx](file:///home/t3/.t3/projects/retireincome/src/components/SharePosterModal.tsx) 一致，支持点击遮罩或按 Esc 关闭）。
  - 弹窗内展示完整可滚动的 Markdown 预览文本、可选「附带个人参数」开关。
  - 提供两个导出按钮：
    - 主按钮：**一键复制 Prompt**（支持 `navigator.clipboard.writeText` 及 `textarea` 降级复制，复制后显示“已复制”状态反馈）。
    - 次按钮：**下载 `.md` 文件**（通过 Blob 触发浏览器下载，文件名包含日期，如 `shanghai-pension-rules-YYYY-MM-DD.md`）。

## Acceptance Criteria

- [ ] **AC-1（入口可达）**：页面顶部 Header 与「测算口径与免责说明」卡片均存在「AI 校验规则」入口按钮，点击均可打开校验规则导出弹窗。
- [ ] **AC-2（默认零隐私泄露）**：首次打开弹窗时，“附带当前参数与测算结果”开关默认为关闭状态；此时预览、复制及下载的文本中仅包含系统计算规则与核验 Prompt，不包含任何用户个人输入或测算结果。
- [ ] **AC-3（可选附带复算案例）**：勾选“附带当前参数与测算结果”后，界面显示隐私提示，且预览/复制/下载的文本实时包含当前测算参数与关键结果；取消勾选后立即移除。
- [ ] **AC-4（单一事实来源）**：导出文本中的默认上海计发基数、缴费指数上下限、划入/自付比例及 40–70 岁计发月数表均直接来源于 [constants.ts](file:///home/t3/.t3/projects/retireincome/src/domain/constants.ts)，并通过单元测试验证一致性。
- [ ] **AC-5（复制与下载可用）**：点击「一键复制 Prompt」能将当前预览文本复制到剪贴板并给出成功反馈；点击「下载 `.md` 文件」能下载包含相同内容的 UTF-8 Markdown 文件。
- [ ] **AC-6（工程质量）**：`npm run typecheck`、`npm run lint`、`npm test`、`npm run build` 全部通过。

## Out of Scope

- 不在应用内接入任何第三方 LLM API、联网搜索接口或 API Key 配置。
- 不提供跳转特定第三方 AI 网站（如 ChatGPT / Kimi / Perplexity / 豆包）的外部快捷链接。
- 不解析或自动回填外部 AI Agent 返回的校验结果到系统参数中。
