<img src="assets/icon.svg" width="64" height="64" alt="">

# retireincome — 上海企业职工养老金计算器

上海市企业职工养老金测算 Web MVP（内置 2025 渐进式延迟退休规则，支持中途转为灵活就业对比与成本/回本分析）。纯前端本地计算，不上传用户隐私数据。

## Docker Compose 部署

```bash
# 默认映射宿主机 8080 端口（可通过 PORT 环境变量覆盖）
docker compose up -d --build

# 如需指定端口（例如 3000）
PORT=3000 docker compose up -d --build
```

启动后访问 `http://<服务器地址>:8080`（健康检查接口：`GET /healthz`）。

停止与卸载：

```bash
docker compose down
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
