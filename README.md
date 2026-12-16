<img src="assets/icon.svg" width="64" height="64" alt="">

# retireincome — 上海企业职工养老金计算器

上海市企业职工养老金测算 Web MVP（内置 2025 渐进式延迟退休规则，支持中途转为灵活就业对比与成本/回本分析）。纯前端本地计算，不上传用户隐私数据。

## Docker Compose 部署（推荐：直接拉取 GHCR 镜像）

项目通过 GitHub Actions 自动构建并发布多架构镜像（`linux/amd64`、`linux/arm64`）至 `ghcr.io/leoshcn/retireincome`。无需克隆整个仓库，仅下载 [docker-compose.yaml](docker-compose.yaml) 即可启动：

```bash
# 拉取镜像并后台启动（默认映射宿主机 8080 端口，可通过 PORT 覆盖）
docker compose up -d

# 如需指定端口或镜像版本（例如端口 3000、版本 1.0.0）
PORT=3000 IMAGE_TAG=1.0.0 docker compose up -d
```

启动后访问 `http://<服务器地址>:8080`（健康检查接口：`GET /healthz`）。

更新到最新镜像：

```bash
docker compose pull && docker compose up -d
```

停止与卸载：

```bash
docker compose down
```

### 本地源码构建镜像

如需从本地源码自行构建 Docker 镜像，可使用 `docker-compose.build.yaml`：

```bash
docker compose -f docker-compose.build.yaml up -d --build
```

## 本地开发

```bash
npm install
npm run dev
```

质量检查：

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
