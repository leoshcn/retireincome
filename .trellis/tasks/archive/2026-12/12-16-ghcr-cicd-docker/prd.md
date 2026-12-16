# GHCR CI/CD Docker 镜像发布流程

## Goal

为 `retireincome` 项目建立基于 GitHub Actions 的 CI/CD 流程，自动执行质量门禁并将更新构建为 `ghcr.io/leoshcn/retireincome` 托管的多架构（`linux/amd64` + `linux/arm64`）Docker 镜像，使用户可直接通过 `docker-compose.yaml` 拉取运行，无需本地源码与编译环境。

## Background & Confirmed Facts

- **仓库与目标镜像**：`git@github.com:leoshcn/retireincome.git`（默认分支 `main`，当前无 git tag），对应 GHCR 镜像地址 `ghcr.io/leoshcn/retireincome`。
- **现有构建与运行**：
  - `Dockerfile`（L1-L22）：两阶段构建（`node:22-alpine` 构建 + `nginx:1.27-alpine` 托管静态产物，暴露 80 端口，内置 `/healthz` 健康检查）；`.dockerignore`（L1-L10）已排除 `node_modules`、`dist`、`.git`、`.trellis`、`.agent` 等。
  - `nginx.conf`（L1-L30）：纯静态 SPA 配置，与 CPU 架构无关。
- **现有质量脚本**（`package.json` L6-L14）：`npm run typecheck`、`npm run lint`、`npm test`、`npm run build`。
- **现有 Compose 与文档**：`docker-compose.yml`（L1-L9）使用本地 `build: .`，映射 `${PORT:-8080}:80`、`container_name: retireincome-web`、`restart: unless-stopped`；`README.md`（L7-L23）当前说明基于 `docker compose up -d --build` 部署。仓库内尚无 `.github/workflows/`。

## Requirements

### R1. CI 质量门禁工作流
- 在 Pull Request 到 `main`、Push 到 `main`、推送 `v*` tag 以及手动 `workflow_dispatch` 时触发。
- 运行 `npm ci`、`npm run typecheck`、`npm run lint`、`npm test`、`npm run build`。
- PR 场景下执行 Docker 镜像构建验证，但**不推送**镜像至 GHCR。

### R2. CD 多架构镜像构建与 GHCR 发布
- 仅在 CI 门禁通过后，针对 Push 到 `main`、`v*` tag 或手动 `workflow_dispatch` 触发镜像构建与推送。
- 使用 GitHub 内置 `GITHUB_TOKEN`（`packages: write`）认证推送到 `ghcr.io/leoshcn/retireincome`。
- 镜像标签策略：
  - Push 到 `main`：`latest`、`sha-<short>`
  - 推送 `v*` 语义化 tag（如 `v1.0.0`）：`1.0.0`、`1.0`、`latest`（预发布 tag 不覆盖 `latest`）
- 同时构建并推送 `linux/amd64` 与 `linux/arm64` 多架构镜像，并优化 `Dockerfile` 构建阶段使其在多架构构建时无需在 QEMU 下运行 Node 编译。
- 注入标准 OCI Labels（`org.opencontainers.image.source`、`revision`、`version` 等），自动关联 GHCR Package 与 GitHub 仓库。

### R3. Docker Compose 拉取部署与本地构建兼容
- 将根目录 `docker-compose.yml` 重命名为 `docker-compose.yaml`，内容改为直接拉取 `image: ghcr.io/leoshcn/retireincome:${IMAGE_TAG:-latest}`，保留 `container_name: retireincome-web`、`ports: "${PORT:-8080}:80"`、`restart: unless-stopped`，确保用户仅凭该文件即可启动服务。
- 新增 `docker-compose.build.yaml` 保留本地源码构建方式，供开发者本地验证 Docker 镜像时使用。

### R4. 文档同步
- 更新 `README.md`，将 Docker Compose 部署说明改为通过 `docker-compose.yaml` 直接拉取 GHCR 镜像运行（含更新镜像、指定端口/镜像版本及本地源码构建说明）。

## Out of Scope

- 不包含自动部署到远端服务器（如 SSH / Watchtower / Kubernetes CD 编排）。
- 不包含自动创建 GitHub Release / Changelog 生成流程。
- 不包含镜像签名（Cosign）或 SBOM / 漏洞扫描合规门禁。
- 不修改应用业务逻辑与前端代码。

## Acceptance Criteria

- [ ] **AC1（CI 门禁）**：`.github/workflows/ci-cd.yml` 语法合法，在 PR / `main` push / `v*` tag / `workflow_dispatch` 时执行 `typecheck`、`lint`、`test`、`build`；PR 时仅验证 Docker 构建不推送。
- [ ] **AC2（CD 发布与多架构）**：CI 通过后，非 PR 场景构建并推送 `linux/amd64,linux/arm64` 镜像至 `ghcr.io/leoshcn/retireincome`，按 `main`（`latest` + `sha-<short>`）和 `v*` tag（semver）正确打标并附带 OCI labels。
- [ ] **AC3（Dockerfile 多架构优化）**：`Dockerfile` 构建阶段使用 `--platform=$BUILDPLATFORM`，本地构建验证通过，产物与运行时行为（端口 80、`/healthz`）不变。
- [ ] **AC4（Compose 契约）**：根目录存在 `docker-compose.yaml`（拉取 `ghcr.io/leoshcn/retireincome:${IMAGE_TAG:-latest}`）与 `docker-compose.build.yaml`（本地构建），原 `docker-compose.yml` 已移除；两个文件均通过 `docker compose config` 校验（若本地环境已安装 docker）。
- [ ] **AC5（文档一致）**：`README.md` 已更新为 GHCR 镜像拉取部署步骤，并保留本地构建与开发质量检查说明。
