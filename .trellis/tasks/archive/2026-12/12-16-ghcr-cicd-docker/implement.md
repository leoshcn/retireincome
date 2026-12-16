# Implementation Plan: GHCR CI/CD Docker 镜像发布流程

## Ordered Checklist

1. **优化 `Dockerfile` 支持多架构高效构建**
   - 修改 `Dockerfile` 第 2 行：`FROM node:22-alpine AS builder` -> `FROM --platform=$BUILDPLATFORM node:22-alpine AS builder`。
   - 保持其余构建与运行阶段（`nginx:1.27-alpine`、端口 80、`/healthz`）不变。

2. **新增 GitHub Actions CI/CD 工作流**
   - 创建 `.github/workflows/ci-cd.yml`：
     - 配置触发器（`push` to `main` & `tags: ['v*']`、`pull_request` to `main`、`workflow_dispatch`）与 `concurrency`。
     - 配置 `ci` job（Node 22 + npm cache + `npm ci` + `typecheck` + `lint` + `test` + `build`）。
     - 配置 `docker` job（`needs: ci`，`permissions: packages: write`，QEMU + Buildx + GHCR login + `metadata-action` + `build-push-action` 多架构构建与 GHA 缓存）。

3. **更新 Docker Compose 文件**
   - 删除原 `docker-compose.yml`。
   - 创建 `docker-compose.yaml`（拉取 `ghcr.io/leoshcn/retireincome:${IMAGE_TAG:-latest}`）。
   - 创建 `docker-compose.build.yaml`（本地源码构建）。

4. **更新 `README.md`**
   - 更新“Docker Compose 部署”章节为通过 `docker-compose.yaml` 拉取 GHCR 镜像运行（含更新、自定义端口与指定镜像标签示例）。
   - 补充“本地源码构建镜像”说明（引用 `docker-compose.build.yaml`）。
   - 保持“本地开发”与“质量检查”章节不变。

5. **验证与质量检查**
   - 运行前端质量检查与静态配置校验。

## Validation Commands

```bash
# 1. 前端质量门禁（确认与 CI 一致且无回归）
npm run typecheck
npm run lint
npm test
npm run build

# 2. YAML 语法校验（Python PyYAML 或等效校验）
python3 -c "import yaml, glob; [yaml.safe_load(open(f)) for f in ['.github/workflows/ci-cd.yml', 'docker-compose.yaml', 'docker-compose.build.yaml']]; print('YAML OK')"

# 3. Docker Compose 配置校验（若本机已安装 docker）
docker compose -f docker-compose.yaml config
docker compose -f docker-compose.build.yaml config
```

## Risky Files & Rollback Points

- **`Dockerfile`**：新增 `--platform=$BUILDPLATFORM` 依赖 BuildKit（Docker 23+ / GitHub Actions Buildx 默认开启）。若极端旧版非 BuildKit 环境本地构建报错，回退该行即可。
- **`docker-compose.yml` -> `docker-compose.yaml`**：属于文件名变更；若已有外部脚本硬编码 `-f docker-compose.yml` 需同步调整。

## Follow-up Checks Before `task.py start`

- 用户显式确认最终规划摘要后，再执行 `python3 ./.trellis/scripts/task.py start 12-16-ghcr-cicd-docker` 并进入 Phase 2 实现。
- 注意：本项目在 Antigravity 平台采用 inline 模式（无需预先填充 `implement.jsonl` / `check.jsonl`）。
