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
