# 桥牌叫牌与出牌演示（simple-bridge-presentation）

面向讲解 / 投屏场景的桥牌教学演示页面：四家手牌、真实叫牌与出牌流程，并集成开源 DDS 双明手分析，一屏展示、无滚动。

## 功能

- **叫牌流程**：固定 `S W N E` 列序，叫牌记录头点击弹出叫品盒；严格递增叫品，支持 Pass / X / XX，三家连 Pass 结束并推导庄家。
- **出牌流程**：庄家下家首攻、跟花色、将牌吃墩、上一墩赢家领出、13 墩结算；支持撤销、最优提示、自动打完。
- **双明手分析**：`bridge-dds` WASM 在 Worker 中离线求解，常驻 4×5 DD 表与 Par；点击 DD 表格子进入假设定约分析；候选牌 ±墩徽标。隐藏任意一家手牌时自动暂停双明手，避免泄露牌面。
- **演示辅助**：手牌单家/全部遮盖、编辑模式补牌与删牌、4 套牌桌风格切换、全屏、按视口高度连续自适应缩放。

## 开发

```bash
npm install
npm run dev           # 本地开发
npm run build         # 类型检查 + 构建到 dist/（base 为 /）
npm run build:base    # 构建到 dist/（base 为 /simple-bridge-presentation/）
```

`vite.config.ts` 直接使用 `package.json` 的 `name` 作为部署 base，因此项目名与静态目录名保持一致。

## 部署

静态产物部署在阿里云 `/www/wwwroot/web/simple-bridge-presentation/`，访问地址：https://oozora.top/simple-bridge-presentation/ 。
