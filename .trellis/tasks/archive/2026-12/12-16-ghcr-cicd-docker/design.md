# Design: GHCR CI/CD Docker 镜像发布流程

## Architecture & Workflow Structure

采用单工作流文件 `.github/workflows/ci-cd.yml`，拆分为两个串联 Job：`ci` -> `docker`。

```text
Trigger (pull_request -> main | push -> main | push -> tags v* | workflow_dispatch)
   │
   ▼
Job 1: ci (ubuntu-latest)
   ├─ actions/checkout@v4
   ├─ actions/setup-node@v4 (node 22, cache: npm)
   ├─ npm ci
   ├─ npm run typecheck
   ├─ npm run lint
   ├─ npm test
   └─ npm run build
   │
   ▼ (needs: ci)
Job 2: docker (ubuntu-latest)
   ├─ permissions: contents: read, packages: write
   ├─ actions/checkout@v4
   ├─ docker/setup-qemu-action@v3
   ├─ docker/setup-buildx-action@v3
   ├─ docker/login-action@v3 (ghcr.io,仅非 PR 时执行)
   ├─ docker/metadata-action@v5 (生成 tags + OCI labels)
   └─ docker/build-push-action@v6
        ├─ platforms: linux/amd64,linux/arm64 (push 时) / linux/amd64 (PR 验证时，更快)
        ├─ push: ${{ github.event_name != 'pull_request' }}
        └─ cache-from / cache-to: type=gha (GitHub Actions Buildx 缓存)
```

### 关键设计决策与权衡

1. **单文件双 Job（`ci` + `docker`）而非双 workflow 文件**
   - 理由：通过 `needs: ci` 严格保证“质量检查不通过绝不推送镜像”，避免两个独立 workflow 并行跑导致破损代码被推送到 `:latest`。
2. **`Dockerfile` 使用 `FROM --platform=$BUILDPLATFORM node:22-alpine AS builder`**
   - 理由：Stage 1 仅产出纯静态文件 `/app/dist`（HTML/JS/CSS），与目标 CPU 架构无关。固定在 `$BUILDPLATFORM`（GitHub runner 原生 `linux/amd64`）上运行 Node 编译，可完全避免在 QEMU 模拟的 `arm64` 下运行 `npm ci` / `vite build` 导致的构建极慢或偶发崩溃；Stage 2（`nginx:1.27-alpine`）仍按目标平台分别拉取 `amd64` 与 `arm64` 基础镜像打包。
3. **PR 阶段仅构建 `linux/amd64` 且 `push: false`**
   - 理由：PR 阶段不具备 `packages: write` 推送需求（且 fork PR 无推送权限），仅做单架构构建验证既能校验 `Dockerfile` 可构建性，又能大幅缩短 PR 反馈时间。
4. **Concurrency 控制**
   - 在 PR 上配置 `cancel-in-progress: true` 节省 runner 时间；在 `main` / tag 推送上设为 `cancel-in-progress: false`，防止发布任务中途被取消。

## Tagging & Metadata Contract (`docker/metadata-action@v5`)

- **镜像名**：`ghcr.io/${{ github.repository }}`（由 `metadata-action` 自动转为小写 `ghcr.io/leoshcn/retireincome`）。
- **标签规则**：
  - `type=ref,event=pr`（仅 PR 验证用，不推送）
  - `type=semver,pattern={{version}}`（`v1.2.3` -> `1.2.3`）
  - `type=semver,pattern={{major}}.{{minor}}`（`v1.2.3` -> `1.2`）
  - `type=sha,prefix=sha-`（`sha-abcdef1`）
  - `type=raw,value=latest,enable={{is_default_branch}}`（Push 到 `main` 或在 `main` 上手动触发时更新 `latest`）
  - `type=semver,pattern=latest`（稳定版 `v*` tag 也更新 `latest`，`metadata-action` 默认跳过预发布版如 `v1.0.0-beta.1`）
- **OCI Labels**：由 `docker/metadata-action` 自动注入 `org.opencontainers.image.source`、`revision`、`version`、`created`、`title` 等，GHCR 会据此自动关联仓库。

## Docker Compose Contract

### 1. `docker-compose.yaml`（默认用户部署，拉取 GHCR 镜像）

```yaml
services:
  retireincome:
    image: ghcr.io/leoshcn/retireincome:${IMAGE_TAG:-latest}
    container_name: retireincome-web
    ports:
      - "${PORT:-8080}:80"
    restart: unless-stopped
```

- 零源码依赖：用户只需单独下载 `docker-compose.yaml` 即可执行 `docker compose up -d`。
- 升级流程：`docker compose pull && docker compose up -d`。
- 版本固定：支持 `IMAGE_TAG=1.0.0 docker compose up -d`。

### 2. `docker-compose.build.yaml`（开发者本地构建）

```yaml
services:
  retireincome:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: retireincome-web
    ports:
      - "${PORT:-8080}:80"
    restart: unless-stopped
```

- 使用方式：`docker compose -f docker-compose.build.yaml up -d --build`。
- 移除原 `docker-compose.yml`，避免同目录同时存在 `.yml` 与 `.yaml` 导致 Docker Compose 默认加载歧义。

## Operational & Rollback Considerations

- **首次推送后的 GHCR 包可见性（重要运维步骤）**：GitHub Packages 首次创建新包时，默认可见性可能为 **Private**。首次 workflow 推送成功后，仓库管理员需在 GitHub 页面 `Packages -> retireincome -> Package settings -> Change visibility` 将其设为 **Public**，匿名用户才能直接通过 `docker-compose.yaml` 免登录拉取。
- **回滚策略**：
  - 镜像回滚：用户可通过 `IMAGE_TAG=sha-<commit>` 或 `IMAGE_TAG=<prev-version>` 秒级回退到历史镜像。
  - 代码回滚：还原 `docker-compose.yml`、删除 `.github/workflows/ci-cd.yml` 与 `docker-compose.build.yaml` 即可恢复原状。
