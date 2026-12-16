# Journal - Leo (Part 1)

> AI development session journal
> Started: 2026-12-16

---



## Session 1: Shanghai Pension Calculator MVP
<!-- trellis-session: v=2 fp=0b79bc7a47b20e7e -->

**Date**: 2026-12-16
**Task**: Shanghai Pension Calculator MVP
**Branch**: `main`

### Summary

Planned, built, tested, Docker-deployed, and published Shanghai enterprise employee pension calculator MVP with flexible employment transition, mobile UX, and QR share poster.

### Main Changes

- Implemented pure TypeScript Shanghai pension engine with 2025 delayed retirement and flexible employment comparison
- Aligned Suishenban wording (months + total principal/interest balance) and added mobile sticky bar + Canvas QR share poster
- Added multi-stage Docker Compose deployment and deployed to 192.168.2.144:8081; pushed to GitHub leoshcn/retireincome

### Git Commits

| Hash | Message |
|------|---------|
| `ac5bae9` | feat: Shanghai pension calculator MVP with mobile UX, share poster, and Docker Compose |
| `a775069` | docs: document frontend directory and state management specs |

### Testing

- [OK] npm run typecheck, npm run lint, npm test (12/12 passed), npm run build

### Status

[OK] **Completed**


## Session 2: GHCR CI/CD Docker 镜像发布流程
<!-- trellis-session: v=2 fp=a4f1087ce3322fc9 -->

**Date**: 2026-12-16
**Task**: GHCR CI/CD Docker 镜像发布流程
**Branch**: `main`

### Summary

建立 GitHub Actions 多架构 CI/CD 工作流自动构建并推送 ghcr.io 镜像，切换 docker-compose.yaml 默认拉取部署

### Main Changes

- 新增 .github/workflows/ci-cd.yml：PR/main/v* tag 质量门禁 + linux/amd64,linux/arm64 多架构构建推送 GHCR
- 优化 Dockerfile builder 阶段使用 --platform=$BUILDPLATFORM 避免 QEMU 编译
- docker-compose.yml 替换为拉取 GHCR 镜像的 docker-compose.yaml，新增 docker-compose.build.yaml 保留本地构建，并同步更新 README.md

### Git Commits

| Hash | Message |
|------|---------|
| `ac41f2e` | ci: add GHCR multi-arch Docker CI/CD workflow and compose pull setup |

### Testing

- [OK] npm run typecheck / lint / test (12 passed) / build 及 js-yaml 校验全部通过

### Status

[OK] **Completed**

### Next Steps

- 首次 GitHub Actions 推送成功后，在 GitHub Packages 将 retireincome 设为 Public


## Session 3: 修复移动端数字输入框退格残留无法删除 0 的问题
<!-- trellis-session: v=2 fp=eb4ac4c4ad4b90cd -->

**Date**: 2026-12-16
**Task**: 修复移动端数字输入框退格残留无法删除 0 的问题
**Branch**: `main`

### Summary

引入受控草稿态 NumericInput 组件，修复手机端删除最后一位数字时因 Number('')===0 立即回弹为无法删除 0 的 bug

### Main Changes

- 新增 src/utils/numericInput.ts：提供草稿校验、解析与失焦兜底纯函数
- 新增 src/components/NumericInput.tsx：聚焦期维护字符串 draft 允许清空与小数中间态，失焦按 fallback 兜底，非聚焦自动同步外部 value
- 重构 src/components/InputForm.tsx 全部 9 个数字输入框为 NumericInput，补充单元测试并沉淀规范至 .trellis/spec/frontend/component-guidelines.md

### Git Commits

| Hash | Message |
|------|---------|
| `f29cea1` | fix: allow clearing numeric inputs on mobile without undeletable 0 |
| `71381ec` | docs(spec): document NumericInput convention for mobile clearing bug |

### Testing

- [OK] npm test (3 files / 16 passed)、npm run typecheck、npm run lint、npm run build 全部通过

### Status

[OK] **Completed**


## Session 4: 增加用其他 AI Agent 校验计算规则功能
<!-- trellis-session: v=2 fp=84b4c11a039159cf -->

**Date**: 2026-12-16
**Task**: 增加用其他 AI Agent 校验计算规则功能
**Branch**: `main`

### Summary

实现纯前端 Markdown 计算规则导出与预览弹窗，支持隐私优先默认仅导出系统规则并可选附带个人参数复算，同步更新 frontend 规格文档

### Main Changes

- 新增 src/utils/ruleVerificationExport.ts 动态读取 constants.ts 常量并生成结构化联网核验 Prompt
- 新增 src/components/RuleVerifyModal.tsx 并在 Header 与口径说明卡片接入双入口
- 补充 4 个单元测试并同步更新 .trellis/spec/frontend/directory-structure.md

### Git Commits

| Hash | Message |
|------|---------|
| `70cffe4` | feat: add AI agent calculation rule verification export |
| `b677043` | docs(spec): document AI rule verification export sync boundary |

### Testing

- [OK] npm run typecheck / lint / test (20 passed) / build 全部通过

### Status

[OK] **Completed**
